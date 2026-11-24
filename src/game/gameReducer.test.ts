import { describe, expect, it } from 'vitest'
import type { GameState, Quest } from '../types/game'
import { applyCompletion, gameReducer } from './gameReducer'

const readDaily: Quest = {
  id: 'q-read',
  title: 'Read for 20 minutes',
  category: 'learning',
  attribute: 'knowledge',
  difficulty: 'medium',
  kind: 'daily',
}

const epicOnce: Quest = {
  id: 'q-epic',
  title: 'Wake up at 6 am seven days in a row',
  category: 'discipline',
  attribute: 'discipline',
  difficulty: 'epic',
  kind: 'one-time',
}

function makeState(): GameState {
  return {
    character: {
      name: 'AK',
      title: 'Novice Seeker',
      totalXp: 450,
      attributes: { strength: 10, discipline: 10, confidence: 10, energy: 10, knowledge: 10 },
    },
    quests: [readDaily, epicOnce],
    log: [],
  }
}

describe('applyCompletion', () => {
  it('adds XP, attribute points and a log entry', () => {
    const { state, result } = applyCompletion(makeState(), 'q-read', '2026-11-23')
    expect(state.character.totalXp).toBe(500)
    expect(state.character.attributes.knowledge).toBe(12)
    expect(state.character.attributes.strength).toBe(10)
    expect(state.log).toEqual([
      { questId: 'q-read', date: '2026-11-23', xp: 50, attribute: 'knowledge', points: 2 },
    ])
    expect(result).toEqual({
      questId: 'q-read',
      xp: 50,
      attribute: 'knowledge',
      points: 2,
      levelsGained: 1,
      newLevel: 2,
    })
  })

  it('reports 0 levels gained when the level does not change', () => {
    const start = { ...makeState(), character: { ...makeState().character, totalXp: 0 } }
    const { result } = applyCompletion(start, 'q-read', '2026-11-23')
    expect(result?.levelsGained).toBe(0)
    expect(result?.newLevel).toBe(1)
  })

  it('pays out an epic quest: 200 XP and +4 points', () => {
    const { state } = applyCompletion(makeState(), 'q-epic', '2026-11-23')
    expect(state.character.totalXp).toBe(650)
    expect(state.character.attributes.discipline).toBe(14)
  })

  it('a second completion of a daily quest on the same day changes nothing', () => {
    const once = applyCompletion(makeState(), 'q-read', '2026-11-23').state
    const twice = applyCompletion(once, 'q-read', '2026-11-23')
    expect(twice.state).toBe(once)
    expect(twice.result).toBeNull()
  })

  it('the same daily quest pays out again the next day', () => {
    const day1 = applyCompletion(makeState(), 'q-read', '2026-11-23').state
    const day2 = applyCompletion(day1, 'q-read', '2026-11-24')
    expect(day2.result).not.toBeNull()
    expect(day2.state.character.totalXp).toBe(550)
    expect(day2.state.log).toHaveLength(2)
  })

  it('a one-time quest cannot be repeated, even on a later day', () => {
    const done = applyCompletion(makeState(), 'q-epic', '2026-11-23').state
    const again = applyCompletion(done, 'q-epic', '2026-12-01')
    expect(again.state).toBe(done)
    expect(again.result).toBeNull()
  })

  it('ignores an unknown quest id', () => {
    const start = makeState()
    const { state, result } = applyCompletion(start, 'q-missing', '2026-11-23')
    expect(state).toBe(start)
    expect(result).toBeNull()
  })

  it('ignores an invalid date', () => {
    const start = makeState()
    const { state, result } = applyCompletion(start, 'q-read', '2026-02-30')
    expect(state).toBe(start)
    expect(result).toBeNull()
  })

  it('never changes the original state object', () => {
    const start = makeState()
    const snapshot = JSON.stringify(start)
    applyCompletion(start, 'q-read', '2026-11-23')
    expect(JSON.stringify(start)).toBe(snapshot)
  })
})

describe('gameReducer', () => {
  it('COMPLETE_QUEST applies the completion', () => {
    const state = gameReducer(makeState(), { type: 'COMPLETE_QUEST', questId: 'q-read', date: '2026-11-23' })
    expect(state.character.totalXp).toBe(500)
  })

  it('COMPLETE_QUEST twice on the same day only pays once', () => {
    const action = { type: 'COMPLETE_QUEST', questId: 'q-read', date: '2026-11-23' } as const
    const once = gameReducer(makeState(), action)
    const twice = gameReducer(once, action)
    expect(twice).toBe(once)
    expect(twice.character.totalXp).toBe(500)
    expect(twice.log).toHaveLength(1)
  })

  it('ADD_QUEST adds a quest with a cleaned title and description', () => {
    const state = gameReducer(makeState(), {
      type: 'ADD_QUEST',
      quest: { ...readDaily, id: 'q-new', title: '  Meditate   10 min ', description: '  Before  bed ' },
    })
    expect(state.quests).toHaveLength(3)
    expect(state.quests[2]).toEqual({ ...readDaily, id: 'q-new', title: 'Meditate 10 min', description: 'Before bed' })
  })

  it('ADD_QUEST leaves out an empty description', () => {
    const state = gameReducer(makeState(), {
      type: 'ADD_QUEST',
      quest: { ...readDaily, id: 'q-new', title: 'Meditate', description: '   ' },
    })
    expect(state.quests[2]).not.toHaveProperty('description')
  })

  it('ADD_QUEST ignores an empty title', () => {
    const start = makeState()
    const state = gameReducer(start, { type: 'ADD_QUEST', quest: { ...readDaily, id: 'q-new', title: '   ' } })
    expect(state).toBe(start)
  })

  it('ADD_QUEST ignores a duplicate id', () => {
    const start = makeState()
    const state = gameReducer(start, { type: 'ADD_QUEST', quest: { ...readDaily, title: 'Another' } })
    expect(state).toBe(start)
  })

  it('RENAME_CHARACTER cleans up the name', () => {
    const state = gameReducer(makeState(), { type: 'RENAME_CHARACTER', name: '  Ada   L  ' })
    expect(state.character.name).toBe('Ada L')
  })

  it('RENAME_CHARACTER keeps the old name when the new one is empty', () => {
    const start = makeState()
    const state = gameReducer(start, { type: 'RENAME_CHARACTER', name: '   ' })
    expect(state).toBe(start)
  })
})

describe('applyCompletion records the actual attribute gain', () => {
  const hardWorkout: Quest = {
    id: 'q-workout',
    title: '30-minute workout',
    category: 'fitness',
    attribute: 'strength',
    difficulty: 'hard',
    kind: 'daily',
  }

  function stateWithStrength(strength: number): GameState {
    const base = makeState()
    return {
      ...base,
      character: { ...base.character, attributes: { ...base.character.attributes, strength } },
      quests: [...base.quests, hardWorkout],
    }
  }

  it('99 + 3 logs +1 (capped at 100) and still awards full XP', () => {
    const { state, result } = applyCompletion(stateWithStrength(99), 'q-workout', '2026-11-23')
    expect(state.character.attributes.strength).toBe(100)
    expect(state.character.totalXp).toBe(550)
    expect(state.log).toEqual([
      { questId: 'q-workout', date: '2026-11-23', xp: 100, attribute: 'strength', points: 1 },
    ])
    expect(result?.points).toBe(1)
    expect(result?.xp).toBe(100)
  })

  it('an attribute already at 100 logs +0 and still awards full XP', () => {
    const { state, result } = applyCompletion(stateWithStrength(100), 'q-workout', '2026-11-23')
    expect(state.character.attributes.strength).toBe(100)
    expect(state.character.totalXp).toBe(550)
    expect(state.log[0].points).toBe(0)
    expect(result?.points).toBe(0)
    expect(result?.xp).toBe(100)
  })
})
