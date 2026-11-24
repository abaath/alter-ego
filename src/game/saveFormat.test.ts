import { describe, expect, it } from 'vitest'
import { INITIAL_GAME_STATE } from '../data/initialGameState'
import type { GameState } from '../types/game'
import { GAME_SAVE_VERSION, parseGameSave, serializeGame } from './saveFormat'

/** A valid, lived-in state: some XP, a renamed character, history, a skill and an achievement. */
function sampleState(): GameState {
  return {
    character: {
      name: 'Ada',
      totalXp: 1350,
      attributes: { strength: 16, discipline: 12, confidence: 10, energy: 11, knowledge: 14 },
    },
    quests: [
      ...INITIAL_GAME_STATE.quests,
      {
        id: 'q-custom',
        title: 'Call a friend',
        description: 'Ten minutes, no phone in hand afterwards',
        category: 'social',
        attribute: 'confidence',
        difficulty: 'easy',
        kind: 'one-time',
      },
    ],
    log: [
      { questId: 'starter-water', date: '2026-11-22', xp: 25, attribute: 'energy', points: 1 },
      { questId: 'starter-read', date: '2026-11-23', xp: 50, attribute: 'knowledge', points: 2 },
    ],
    unlockedSkills: [{ id: 'strength-1', date: '2026-11-23' }],
    achievements: [{ id: 'first-quest', date: '2026-11-22' }],
  }
}

/** Builds a raw v1 save string around a (possibly broken) state value. */
function v1(state: unknown, revision: unknown = 3): string {
  return JSON.stringify({ version: 1, revision, state })
}

describe('serializeGame', () => {
  it('writes a versioned envelope with the revision', () => {
    const saved = JSON.parse(serializeGame(sampleState(), 7))
    expect(GAME_SAVE_VERSION).toBe(1)
    expect(saved.version).toBe(1)
    expect(saved.revision).toBe(7)
  })

  it('leaves the avatar and saved image out (they have their own key)', () => {
    const state = sampleState()
    state.character = {
      ...state.character,
      avatar: { kind: 'emblem', id: 'sage' },
      savedUpload: { dataUrl: 'data:image/png;base64,iVBORw0KGgo=' },
    }
    const saved = JSON.parse(serializeGame(state, 1))
    expect(Object.keys(saved.state.character).sort()).toEqual(['attributes', 'name', 'totalXp'])
  })
})

describe('parseGameSave: fresh, loaded, newer', () => {
  it('starts fresh (writable) when nothing is saved', () => {
    expect(parseGameSave(null)).toEqual({
      state: INITIAL_GAME_STATE,
      revision: 0,
      status: 'fresh',
      issues: [],
      writable: true,
    })
  })

  it('round-trips a valid save exactly', () => {
    const result = parseGameSave(serializeGame(sampleState(), 12))
    expect(result).toEqual({ state: sampleState(), revision: 12, status: 'loaded', issues: [], writable: true })
  })

  it('treats a save from a newer version as read-only: starts fresh in memory and must never write', () => {
    const result = parseGameSave(JSON.stringify({ version: GAME_SAVE_VERSION + 1, revision: 40, state: {} }))
    expect(result.status).toBe('newer')
    expect(result.writable).toBe(false)
    expect(result.state).toEqual(INITIAL_GAME_STATE)
    expect(result.issues).toHaveLength(1)
  })
})

describe('parseGameSave: migration from an unversioned (v0) save', () => {
  it('migrates a bare game state with no version field', () => {
    const result = parseGameSave(JSON.stringify(sampleState()))
    expect(result.status).toBe('migrated')
    expect(result.state).toEqual(sampleState())
    expect(result.revision).toBe(0)
    expect(result.writable).toBe(true)
  })

  it('reports a migrated save with broken fields as recovered', () => {
    const broken = { ...sampleState(), log: 'nope' }
    const result = parseGameSave(JSON.stringify(broken))
    expect(result.status).toBe('recovered')
    expect(result.state.log).toEqual([])
  })
})

describe('parseGameSave: corrupted data never crashes', () => {
  it.each([
    ['invalid JSON', '{"version":1,'],
    ['an empty string', ''],
    ['a JSON array', '[1,2,3]'],
    ['a JSON number', '42'],
    ['a JSON string', '"save"'],
    ['JSON null', 'null'],
    ['a negative version', JSON.stringify({ version: -1, state: {} })],
    ['a fractional version', JSON.stringify({ version: 1.5, state: {} })],
    ['a version given as text', JSON.stringify({ version: '1', state: {} })],
    ['a v1 envelope whose state is not an object', JSON.stringify({ version: 1, revision: 1, state: 'x' })],
  ])('recovers from %s with the starting state', (_label, raw) => {
    const result = parseGameSave(raw)
    expect(result.status).toBe('recovered')
    expect(result.state).toEqual(INITIAL_GAME_STATE)
    expect(result.writable).toBe(true)
    expect(result.issues.length).toBeGreaterThan(0)
  })

  it('does not let a "__proto__" key in saved data change any prototype', () => {
    const raw = '{"version":1,"revision":1,"state":{"__proto__":{"polluted":true},"character":{"name":"Ada"}}}'
    const result = parseGameSave(raw)
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    expect(result.state.character.name).toBe('Ada')
  })
})

describe('parseGameSave: partial data keeps whatever is valid', () => {
  it('restores the starter quests when the quests field is missing', () => {
    const state: Record<string, unknown> = { ...sampleState() }
    delete state.quests
    const result = parseGameSave(v1(state))
    expect(result.status).toBe('recovered')
    expect(result.state.quests).toEqual(INITIAL_GAME_STATE.quests)
    expect(result.state.log).toEqual(sampleState().log)
  })

  it('keeps an empty quest list as empty', () => {
    expect(parseGameSave(v1({ ...sampleState(), quests: [] })).state.quests).toEqual([])
  })

  it.each([['log'], ['unlockedSkills'], ['achievements']] as const)('uses an empty list when %s is missing', (key) => {
    const state: Record<string, unknown> = { ...sampleState() }
    delete state[key]
    const result = parseGameSave(v1(state))
    expect(result.state[key]).toEqual([])
    expect(result.status).toBe('recovered')
  })

  it('uses the starting character when the character is missing', () => {
    const state: Record<string, unknown> = { ...sampleState() }
    delete state.character
    expect(parseGameSave(v1(state)).state.character).toEqual(INITIAL_GAME_STATE.character)
  })

  it('treats a negative or non-integer revision as 0', () => {
    expect(parseGameSave(v1(sampleState(), -4)).revision).toBe(0)
    expect(parseGameSave(v1(sampleState(), 2.5)).revision).toBe(0)
  })
})

describe('parseGameSave: field validation', () => {
  function withCharacter(character: Record<string, unknown>) {
    return parseGameSave(v1({ ...sampleState(), character: { ...sampleState().character, ...character } }))
  }

  it.each([
    ['a number', 7, 'AK'],
    ['blank', '   ', 'AK'],
    ['too long', 'A'.repeat(40), 'A'.repeat(24)],
    ['padded', '  Ada   Lovelace ', 'Ada Lovelace'],
  ])('cleans a name that is %s', (_label, name, expected) => {
    expect(withCharacter({ name }).state.character.name).toBe(expected)
  })

  it.each([
    ['negative', -5],
    ['fractional', 1.5],
    ['text', '900'],
  ])('resets a %s totalXp to 0', (_label, totalXp) => {
    const result = withCharacter({ totalXp })
    expect(result.state.character.totalXp).toBe(0)
    expect(result.status).toBe('recovered')
  })

  it('resets an infinite totalXp (1e400 in the saved JSON text) to 0 and keeps the other fields', () => {
    // 1e400 cannot be written as a JS number, but it can appear in saved text; JSON.parse makes it Infinity.
    const raw = v1(sampleState()).replace('"totalXp":1350', '"totalXp":1e400')
    expect(raw).toContain('"totalXp":1e400')
    const result = parseGameSave(raw)
    expect(result.state.character.totalXp).toBe(0)
    expect(result.status).toBe('recovered')
    expect(result.state).toEqual({ ...sampleState(), character: { ...sampleState().character, totalXp: 0 } })
  })

  it('resets only the invalid attributes to the starting value of 10', () => {
    const result = withCharacter({ attributes: { strength: 150, discipline: -1, confidence: 'x', energy: 30 } })
    expect(result.state.character.attributes).toEqual({
      strength: 10,
      discipline: 10,
      confidence: 10,
      energy: 30,
      knowledge: 10,
    })
  })

  it('drops invalid quests, keeps valid ones, cleans titles and drops blank descriptions', () => {
    const good = sampleState().quests[0]
    const result = parseGameSave(
      v1({
        ...sampleState(),
        quests: [
          { ...good, title: '  Drink   water ', description: '   ' },
          { ...good, id: 'dup', title: 'One' },
          { ...good, id: 'dup', title: 'Duplicate id' },
          { ...good, id: 'bad-cat', category: 'gaming' },
          { ...good, id: 'bad-diff', difficulty: 'legendary' },
          { ...good, id: 'bad-kind', kind: 'weekly' },
          { ...good, id: 'bad-attr', attribute: 'luck' },
          { ...good, id: '', title: 'No id' },
          { ...good, id: 'blank-title', title: '   ' },
          'not a quest',
        ],
      }),
    )
    expect(result.state.quests).toEqual([
      { ...good, title: 'Drink water' },
      { ...good, id: 'dup', title: 'One' },
    ])
    expect(result.status).toBe('recovered')
  })

  it('drops invalid log entries and keeps valid ones', () => {
    const good = sampleState().log[0]
    const result = parseGameSave(
      v1({
        ...sampleState(),
        log: [
          good,
          { ...good, date: '2026-13-01' },
          { ...good, date: 'yesterday' },
          { ...good, attribute: 'luck' },
          { ...good, xp: -25 },
          { ...good, points: 1.5 },
          { ...good, questId: 42 },
          null,
        ],
      }),
    )
    expect(result.state.log).toEqual([good])
  })

  it('drops unknown or badly dated skills and achievements and removes duplicates', () => {
    const result = parseGameSave(
      v1({
        ...sampleState(),
        unlockedSkills: [
          { id: 'strength-1', date: '2026-11-23' },
          { id: 'strength-1', date: '2026-11-24' },
          { id: 'flying-1', date: '2026-11-23' },
          { id: 'energy-1', date: 'soon' },
        ],
        achievements: [
          { id: 'first-quest', date: '2026-11-22' },
          { id: 'first-quest', date: '2026-11-23' },
          { id: 'speedrun', date: '2026-11-22' },
        ],
      }),
    )
    expect(result.state.unlockedSkills).toEqual([{ id: 'strength-1', date: '2026-11-23' }])
    expect(result.state.achievements).toEqual([{ id: 'first-quest', date: '2026-11-22' }])
  })

  it('ignores avatar fields found inside the main save', () => {
    const result = withCharacter({ avatar: { kind: 'emblem', id: 'oracle' } })
    expect('avatar' in result.state.character).toBe(false)
    expect(result.status).toBe('loaded')
  })
})
