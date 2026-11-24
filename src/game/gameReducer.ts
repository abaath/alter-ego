import type { AttributeKey, AvatarChoice } from '../types/character'
import type { AchievementId, GameState, Quest } from '../types/game'
import { evaluateAchievements } from './achievements'
import { DEFAULT_AVATAR, parseAvatar, parseSavedUpload } from './avatar'
import { isDateKey } from './dates'
import { levelFromXp, levelsGained } from './level'
import { normalizeName } from './name'
import { canComplete, normalizeQuestDescription, normalizeQuestTitle } from './quests'
import { applyAttributeGain, rewardFor } from './rewards'
import { canUnlockSkill, getSkill } from './skills'

export type GameAction =
  | { type: 'ADD_QUEST'; quest: Quest }
  | { type: 'COMPLETE_QUEST'; questId: string; date: string }
  | { type: 'RENAME_CHARACTER'; name: string }
  | { type: 'UNLOCK_SKILL'; skillId: string; date: string }
  | { type: 'SET_AVATAR'; avatar: AvatarChoice }
  | { type: 'CLEAR_UPLOAD' }
  /** Adopt a newer (already validated) save written by another tab. */
  | { type: 'LOAD_STATE'; state: GameState }

/** What a successful completion earned, for the reward message and level-up modal. */
export interface CompletionResult {
  questId: string
  xp: number
  attribute: AttributeKey
  points: number
  levelsGained: number
  newLevel: number
}

export interface SkillUnlockResult {
  skillId: string
}

/** Records any newly earned achievements on `date`. Already-earned ones are never added again. */
function awardAchievements(
  state: GameState,
  date: string,
): { state: GameState; achievements: AchievementId[] } {
  const achievements = evaluateAchievements(state, date)
  if (achievements.length === 0) {
    return { state, achievements }
  }
  return {
    state: { ...state, achievements: [...state.achievements, ...achievements.map((id) => ({ id, date }))] },
    achievements,
  }
}

/**
 * Completes a quest on `date` if the rules allow it, then awards achievements.
 * Returns the same state object, a null result and no achievements when nothing should change.
 */
export function applyCompletion(
  state: GameState,
  questId: string,
  date: string,
): { state: GameState; result: CompletionResult | null; achievements: AchievementId[] } {
  const quest = state.quests.find((candidate) => candidate.id === questId)
  if (!quest || !isDateKey(date) || !canComplete(quest, state.log, date)) {
    return { state, result: null, achievements: [] }
  }

  const reward = rewardFor(quest.difficulty)
  const oldXp = state.character.totalXp
  const newXp = oldXp + reward.xp

  // XP is always awarded in full; attribute points are capped, so record what was actually gained.
  const attributes = applyAttributeGain(state.character.attributes, quest.attribute, reward.points)
  const pointsGained = attributes[quest.attribute] - state.character.attributes[quest.attribute]

  const completed: GameState = {
    ...state,
    character: {
      ...state.character,
      totalXp: newXp,
      attributes,
    },
    log: [
      ...state.log,
      { questId, date, xp: reward.xp, attribute: quest.attribute, points: pointsGained },
    ],
  }
  const awarded = awardAchievements(completed, date)

  return {
    state: awarded.state,
    result: {
      questId,
      xp: reward.xp,
      attribute: quest.attribute,
      points: pointsGained,
      levelsGained: levelsGained(oldXp, newXp),
      newLevel: levelFromXp(newXp),
    },
    achievements: awarded.achievements,
  }
}

/**
 * Unlocks a skill on `date` if it is available (prerequisite, attribute and a skill point),
 * then awards achievements. Returns the same state object when nothing should change.
 */
export function applySkillUnlock(
  state: GameState,
  skillId: string,
  date: string,
): { state: GameState; result: SkillUnlockResult | null; achievements: AchievementId[] } {
  const skill = getSkill(skillId)
  if (!skill || !isDateKey(date) || !canUnlockSkill(skill, state)) {
    return { state, result: null, achievements: [] }
  }

  const unlocked: GameState = {
    ...state,
    unlockedSkills: [...state.unlockedSkills, { id: skillId, date }],
  }
  const awarded = awardAchievements(unlocked, date)

  return { state: awarded.state, result: { skillId }, achievements: awarded.achievements }
}

function addQuest(state: GameState, incoming: Quest): GameState {
  const title = normalizeQuestTitle(incoming.title)
  if (title === '' || state.quests.some((quest) => quest.id === incoming.id)) {
    return state
  }
  const { description, ...rest } = incoming
  const cleanDescription = normalizeQuestDescription(description ?? '')
  const quest: Quest = cleanDescription
    ? { ...rest, title, description: cleanDescription }
    : { ...rest, title }
  return { ...state, quests: [...state.quests, quest] }
}

function renameCharacter(state: GameState, input: string): GameState {
  const name = normalizeName(input, state.character.name)
  if (name === state.character.name) {
    return state
  }
  return { ...state, character: { ...state.character, name } }
}

function sameValue(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/**
 * Re-checks the payload with parseAvatar (the picker already validated it; this guards every
 * other path). An upload also becomes the saved image; an emblem leaves the saved image alone.
 * Invalid or unchanged: returns the same state.
 */
function setAvatar(state: GameState, input: unknown): GameState {
  const avatar = parseAvatar(input)
  if (avatar === null) return state
  const savedUpload =
    avatar.kind === 'upload'
      ? parseSavedUpload({ dataUrl: avatar.dataUrl, description: avatar.description })
      : parseSavedUpload(state.character.savedUpload)
  if (
    sameValue(avatar, parseAvatar(state.character.avatar)) &&
    sameValue(savedUpload, parseSavedUpload(state.character.savedUpload))
  ) {
    return state
  }
  const character = { ...state.character, avatar }
  if (avatar.kind === 'upload' && savedUpload) character.savedUpload = savedUpload
  return { ...state, character }
}

/**
 * Removes the saved image (including a corrupted one). If an uploaded image was the active
 * avatar, falls back to the default emblem. Nothing to remove: returns the same state.
 */
function clearUpload(state: GameState): GameState {
  const { savedUpload, ...rest } = state.character
  const activeIsUpload = state.character.avatar?.kind === 'upload'
  if (savedUpload === undefined && !activeIsUpload) return state
  return { ...state, character: activeIsUpload ? { ...rest, avatar: DEFAULT_AVATAR } : rest }
}

/**
 * Replaces the game progress with a loaded state but keeps this tab's avatar and kept image,
 * which are saved under their own key.
 */
function loadState(state: GameState, incoming: GameState): GameState {
  const { name, totalXp, attributes } = incoming.character
  const { avatar, savedUpload } = state.character
  const character: GameState['character'] = { name, totalXp, attributes }
  if (avatar !== undefined) character.avatar = avatar
  if (savedUpload !== undefined) character.savedUpload = savedUpload
  return {
    character,
    quests: incoming.quests,
    log: incoming.log,
    unlockedSkills: incoming.unlockedSkills,
    achievements: incoming.achievements,
  }
}

/** Pure reducer: never reads the clock or storage, never changes `state` in place. */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'ADD_QUEST':
      return addQuest(state, action.quest)
    case 'COMPLETE_QUEST':
      return applyCompletion(state, action.questId, action.date).state
    case 'RENAME_CHARACTER':
      return renameCharacter(state, action.name)
    case 'UNLOCK_SKILL':
      return applySkillUnlock(state, action.skillId, action.date).state
    case 'SET_AVATAR':
      return setAvatar(state, action.avatar)
    case 'CLEAR_UPLOAD':
      return clearUpload(state)
    case 'LOAD_STATE':
      return loadState(state, action.state)
  }
}
