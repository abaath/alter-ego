/**
 * Versioned main save (pure: no storage access; src/utils/storage.ts reads and writes the string).
 * Envelope: { version, revision, state }. The avatar has its own key and format (avatarSaveFormat.ts).
 *
 * Loading never throws: every field is checked on its own and falls back safely, so partial or
 * damaged data keeps whatever is still valid.
 */
import { ACHIEVEMENTS } from '../data/achievements'
import { ATTRIBUTES, ATTRIBUTE_MAX } from '../data/attributes'
import { INITIAL_GAME_STATE } from '../data/initialGameState'
import { DIFFICULTIES, QUEST_CATEGORIES, QUEST_KINDS } from '../data/questOptions'
import { SKILLS } from '../data/skills'
import type { AttributeKey, AttributeValues, Character } from '../types/character'
import type { AchievementId, CompletionRecord, EarnedAchievement, GameState, Quest, UnlockedSkill } from '../types/game'
import { STARTING_ATTRIBUTE_VALUE } from './achievements'
import { isDateKey } from './dates'
import { normalizeName } from './name'
import { normalizeQuestDescription, normalizeQuestTitle } from './quests'

export const GAME_SAVE_VERSION = 1

export type GameLoadStatus = 'fresh' | 'loaded' | 'migrated' | 'recovered' | 'newer'

export interface GameLoadResult {
  state: GameState
  revision: number
  status: GameLoadStatus
  /** Human-readable notes about anything that was missing, fixed or dropped. */
  issues: string[]
  /** False for a save from a newer version: it must never be overwritten by this version. */
  writable: boolean
}

type Record_ = Record<string, unknown>

function isRecord(value: unknown): value is Record_ {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isWholeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
}

const ATTRIBUTE_KEYS = ATTRIBUTES.map((a) => a.key)
const CATEGORY_KEYS = QUEST_CATEGORIES.map((c) => c.key)
const DIFFICULTY_KEYS = DIFFICULTIES.map((d) => d.key)
const KIND_KEYS = QUEST_KINDS.map((k) => k.key)
const SKILL_IDS = SKILLS.map((s) => s.id)
const ACHIEVEMENT_IDS = ACHIEVEMENTS.map((a) => a.id)

/** Writes the main save. Avatar fields are left out on purpose: they live under their own key. */
export function serializeGame(state: GameState, revision: number): string {
  const { name, totalXp, attributes } = state.character
  return JSON.stringify({
    version: GAME_SAVE_VERSION,
    revision,
    state: {
      character: { name, totalXp, attributes },
      quests: state.quests,
      log: state.log,
      unlockedSkills: state.unlockedSkills,
      achievements: state.achievements,
    },
  })
}

function sanitizeCharacter(value: unknown, issues: string[]): Character {
  const fallback = INITIAL_GAME_STATE.character
  if (!isRecord(value)) {
    issues.push('Character data was missing; starting character used.')
    return fallback
  }

  let name = fallback.name
  if (typeof value.name === 'string') {
    name = normalizeName(value.name, fallback.name)
    if (name !== value.name) issues.push('Character name was cleaned up.')
  } else {
    issues.push('Character name was missing.')
  }

  let totalXp = 0
  if (isWholeNumber(value.totalXp)) totalXp = value.totalXp
  else issues.push('Total XP was invalid and was reset to 0.')

  const source = isRecord(value.attributes) ? value.attributes : {}
  const attributes = {} as AttributeValues
  for (const key of ATTRIBUTE_KEYS) {
    const raw = source[key]
    const valid = typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw <= ATTRIBUTE_MAX
    attributes[key] = valid ? raw : STARTING_ATTRIBUTE_VALUE
    if (!valid) issues.push(`Attribute ${key} was invalid and was reset.`)
  }

  return { name, totalXp, attributes }
}

function sanitizeQuest(value: unknown): { quest: Quest; changed: boolean } | null {
  if (!isRecord(value)) return null
  const { id, category, attribute, difficulty, kind } = value
  if (typeof id !== 'string' || id === '' || typeof value.title !== 'string') return null
  if (!oneOf(category, CATEGORY_KEYS) || !oneOf(attribute, ATTRIBUTE_KEYS)) return null
  if (!oneOf(difficulty, DIFFICULTY_KEYS) || !oneOf(kind, KIND_KEYS)) return null
  const title = normalizeQuestTitle(value.title)
  if (title === '') return null
  const description = typeof value.description === 'string' ? normalizeQuestDescription(value.description) : ''
  const quest: Quest = { id, title, category, attribute, difficulty, kind }
  if (description) quest.description = description
  const changed = title !== value.title || (value.description !== undefined && description !== value.description)
  return { quest, changed }
}

function sanitizeQuests(value: unknown, issues: string[]): Quest[] {
  if (value === undefined) {
    issues.push('Quest list was missing; starter quests restored.')
    return INITIAL_GAME_STATE.quests
  }
  if (!Array.isArray(value)) {
    issues.push('Quest list was invalid; starter quests restored.')
    return INITIAL_GAME_STATE.quests
  }
  const quests: Quest[] = []
  const seen = new Set<string>()
  let dropped = 0
  let cleaned = 0
  for (const entry of value) {
    const result = sanitizeQuest(entry)
    if (!result || seen.has(result.quest.id)) {
      dropped += 1
      continue
    }
    seen.add(result.quest.id)
    if (result.changed) cleaned += 1
    quests.push(result.quest)
  }
  if (dropped) issues.push(`${dropped} invalid quest(s) were removed.`)
  if (cleaned) issues.push(`${cleaned} quest(s) were cleaned up.`)
  return quests
}

/** Shared handling for the three history lists: missing or not a list means an empty list. */
function sanitizeList<T>(
  value: unknown,
  label: string,
  issues: string[],
  check: (entry: unknown) => T | null,
  keyOf?: (entry: T) => string,
): T[] {
  if (!Array.isArray(value)) {
    issues.push(`${label} was missing or invalid; an empty list was used.`)
    return []
  }
  const out: T[] = []
  const seen = new Set<string>()
  let dropped = 0
  for (const entry of value) {
    const valid = check(entry)
    const key = valid && keyOf ? keyOf(valid) : null
    if (!valid || (key !== null && seen.has(key))) {
      dropped += 1
      continue
    }
    if (key !== null) seen.add(key)
    out.push(valid)
  }
  if (dropped) issues.push(`${dropped} invalid ${label.toLowerCase()} entr${dropped === 1 ? 'y was' : 'ies were'} removed.`)
  return out
}

function checkLogEntry(entry: unknown): CompletionRecord | null {
  if (!isRecord(entry)) return null
  const { questId, date, xp, attribute, points } = entry
  if (typeof questId !== 'string' || typeof date !== 'string' || !isDateKey(date)) return null
  if (!isWholeNumber(xp) || !isWholeNumber(points) || !oneOf<AttributeKey>(attribute, ATTRIBUTE_KEYS)) return null
  return { questId, date, xp, attribute, points }
}

function checkSkill(entry: unknown): UnlockedSkill | null {
  if (!isRecord(entry)) return null
  const { id, date } = entry
  if (!oneOf(id, SKILL_IDS) || typeof date !== 'string' || !isDateKey(date)) return null
  return { id, date }
}

function checkAchievement(entry: unknown): EarnedAchievement | null {
  if (!isRecord(entry)) return null
  const { id, date } = entry
  if (!oneOf<AchievementId>(id, ACHIEVEMENT_IDS) || typeof date !== 'string' || !isDateKey(date)) return null
  return { id, date }
}

/** Rebuilds a complete, valid GameState from untrusted data, noting every fix in `issues`. */
function sanitizeGameState(value: unknown, issues: string[]): GameState {
  if (!isRecord(value)) {
    issues.push('Saved game data was not readable; a fresh start was used.')
    return INITIAL_GAME_STATE
  }
  return {
    character: sanitizeCharacter(value.character, issues),
    quests: sanitizeQuests(value.quests, issues),
    log: sanitizeList(value.log, 'Quest history', issues, checkLogEntry),
    unlockedSkills: sanitizeList(value.unlockedSkills, 'Unlocked skills', issues, checkSkill, (s) => s.id),
    achievements: sanitizeList(value.achievements, 'Achievements', issues, checkAchievement, (a) => a.id),
  }
}

/**
 * Migrations from each old version to the next. v0 is an unversioned save: a bare game state.
 * Add `1: (envelope) => ({ version: 2, ... })` here when the format next changes.
 */
const MIGRATIONS: Readonly<Record<number, (data: Record_) => Record_>> = {
  0: (bareState) => ({ version: 1, revision: 0, state: bareState }),
}

function recovered(issue: string): GameLoadResult {
  return { state: INITIAL_GAME_STATE, revision: 0, status: 'recovered', issues: [issue], writable: true }
}

/** Reads the main save string (or null when nothing is saved). Never throws. */
export function parseGameSave(raw: string | null): GameLoadResult {
  if (raw === null) {
    return { state: INITIAL_GAME_STATE, revision: 0, status: 'fresh', issues: [], writable: true }
  }

  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return recovered('Saved game data could not be read; a fresh start was used.')
  }
  if (!isRecord(data)) return recovered('Saved game data was not in the expected format; a fresh start was used.')

  let envelope: Record_ = data
  let version = 'version' in data ? data.version : 0
  if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 0) {
    return recovered('Saved game version was invalid; a fresh start was used.')
  }
  if (version > GAME_SAVE_VERSION) {
    return {
      state: INITIAL_GAME_STATE,
      revision: 0,
      status: 'newer',
      issues: ['This save is from a newer version of ALTER EGO, so it was left untouched.'],
      writable: false,
    }
  }

  const migrated = version < GAME_SAVE_VERSION
  while (version < GAME_SAVE_VERSION) {
    envelope = MIGRATIONS[version](envelope)
    version += 1
  }

  const issues: string[] = []
  const state = sanitizeGameState(envelope.state, issues)
  const revision = isWholeNumber(envelope.revision) ? envelope.revision : 0
  const status: GameLoadStatus = issues.length > 0 ? 'recovered' : migrated ? 'migrated' : 'loaded'
  return { state, revision, status, issues, writable: true }
}
