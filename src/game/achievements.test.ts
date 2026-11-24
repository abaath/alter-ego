import { describe, expect, it } from 'vitest'
import { ACHIEVEMENTS } from '../data/achievements'
import { INITIAL_GAME_STATE } from '../data/initialGameState'
import type { AttributeValues } from '../types/character'
import type { CompletionRecord, GameState, Quest } from '../types/game'
import { addDays } from './dates'
import { ACHIEVEMENT_RULES, STARTING_ATTRIBUTE_VALUE, evaluateAchievements } from './achievements'

const TODAY = '2026-11-23'

const dailyA: Quest = { id: 'd-a', title: 'A', category: 'health', attribute: 'energy', difficulty: 'easy', kind: 'daily' }
const dailyB: Quest = { id: 'd-b', title: 'B', category: 'learning', attribute: 'knowledge', difficulty: 'easy', kind: 'daily' }
const once: Quest = { id: 'o-1', title: 'C', category: 'social', attribute: 'confidence', difficulty: 'easy', kind: 'one-time' }

function entry(questId: string, date: string): CompletionRecord {
  return { questId, date, xp: 25, attribute: 'energy', points: 1 }
}

/** `count` completions, all on one date. */
function completions(count: number, date = TODAY): CompletionRecord[] {
  return Array.from({ length: count }, (_, i) => entry(`q-${i}`, date))
}

/** One completion per day for `days` consecutive days ending on `end`. */
function streak(days: number, end = TODAY): CompletionRecord[] {
  return Array.from({ length: days }, (_, i) => entry(`q-${i}`, addDays(end, -i)))
}

function makeState(overrides: Partial<GameState> & { attributes?: Partial<AttributeValues>; totalXp?: number } = {}): GameState {
  const { attributes, totalXp, ...rest } = overrides
  return {
    character: {
      name: 'AK',
      totalXp: totalXp ?? 0,
      attributes: { strength: 10, discipline: 10, confidence: 10, energy: 10, knowledge: 10, ...attributes },
    },
    quests: [dailyA, dailyB, once],
    log: [],
    unlockedSkills: [],
    achievements: [],
    ...rest,
  }
}

const unlocked = (...ids: string[]) => ids.map((id) => ({ id, date: TODAY }))

describe('achievement definitions and rules', () => {
  it('has the 11 agreed achievements', () => {
    expect(ACHIEVEMENTS.map((a) => a.id)).toEqual([
      'first-quest', 'quests-10', 'quests-50', 'level-5', 'level-10', 'improve-every-attribute',
      'all-daily-quests', 'streak-7', 'streak-30', 'first-skill', 'branch-master',
    ])
  })

  it('every definition has a rule and every rule has a definition', () => {
    expect(Object.keys(ACHIEVEMENT_RULES).sort()).toEqual(ACHIEVEMENTS.map((a) => a.id).sort())
  })

  it('the starting attribute value matches the initial game state', () => {
    expect(STARTING_ATTRIBUTE_VALUE).toBe(10)
    for (const value of Object.values(INITIAL_GAME_STATE.character.attributes)) {
      expect(value).toBe(STARTING_ATTRIBUTE_VALUE)
    }
  })

  it('a fresh game has earned nothing', () => {
    expect(evaluateAchievements(INITIAL_GAME_STATE, TODAY)).toEqual([])
  })
})

describe('thresholds (exactly at the threshold, and one below)', () => {
  // [test name, state below threshold, state at threshold, achievement id]
  const cases: Array<[string, GameState, GameState, string]> = [
    ['first quest: 0 vs 1 completion', makeState(), makeState({ log: completions(1) }), 'first-quest'],
    ['10 quests: 9 vs 10', makeState({ log: completions(9) }), makeState({ log: completions(10) }), 'quests-10'],
    ['50 quests: 49 vs 50', makeState({ log: completions(49) }), makeState({ log: completions(50) }), 'quests-50'],
    ['level 5: 1999 XP vs 2000 XP', makeState({ totalXp: 1999 }), makeState({ totalXp: 2000 }), 'level-5'],
    ['level 10: 4499 XP vs 4500 XP', makeState({ totalXp: 4499 }), makeState({ totalXp: 4500 }), 'level-10'],
    [
      'improve every attribute: one still at 10 vs all at 11',
      makeState({ attributes: { strength: 11, discipline: 11, confidence: 11, energy: 11, knowledge: 10 } }),
      makeState({ attributes: { strength: 11, discipline: 11, confidence: 11, energy: 11, knowledge: 11 } }),
      'improve-every-attribute',
    ],
    [
      'all daily quests: one of two done today vs both done today',
      makeState({ log: [entry('d-a', TODAY)] }),
      makeState({ log: [entry('d-a', TODAY), entry('d-b', TODAY)] }),
      'all-daily-quests',
    ],
    ['7-day streak: 6 vs 7 days', makeState({ log: streak(6) }), makeState({ log: streak(7) }), 'streak-7'],
    ['30-day streak: 29 vs 30 days', makeState({ log: streak(29) }), makeState({ log: streak(30) }), 'streak-30'],
    ['first skill: 0 vs 1 unlocked', makeState(), makeState({ unlockedSkills: unlocked('energy-1') }), 'first-skill'],
    [
      'branch master: 2 vs 3 tiers of one branch',
      makeState({ unlockedSkills: unlocked('strength-1', 'strength-2') }),
      makeState({ unlockedSkills: unlocked('strength-1', 'strength-2', 'strength-3') }),
      'branch-master',
    ],
  ]

  it.each(cases)('%s', (_name, below, atThreshold, id) => {
    expect(evaluateAchievements(below, TODAY)).not.toContain(id)
    expect(evaluateAchievements(atThreshold, TODAY)).toContain(id)
  })
})

describe('edge cases', () => {
  it('improve every attribute: exactly 10 does not count as improved', () => {
    expect(evaluateAchievements(makeState(), TODAY)).not.toContain('improve-every-attribute')
  })

  it('all daily quests: needs at least one daily quest', () => {
    const state = makeState({ quests: [once], log: [entry('o-1', TODAY)] })
    expect(evaluateAchievements(state, TODAY)).not.toContain('all-daily-quests')
  })

  it('all daily quests: completions on another day do not count', () => {
    const yesterday = addDays(TODAY, -1)
    const state = makeState({ log: [entry('d-a', yesterday), entry('d-b', yesterday)] })
    expect(evaluateAchievements(state, TODAY)).not.toContain('all-daily-quests')
  })

  it('all daily quests: one-time quests are not required', () => {
    const state = makeState({ log: [entry('d-a', TODAY), entry('d-b', TODAY)] })
    expect(evaluateAchievements(state, TODAY)).toContain('all-daily-quests')
  })

  it('7-day streak: a gap breaks the run', () => {
    const log = [...streak(3), ...streak(3, addDays(TODAY, -4))]
    expect(evaluateAchievements(makeState({ log }), TODAY)).not.toContain('streak-7')
  })

  it('branch master: three skills across different branches is not enough', () => {
    const state = makeState({ unlockedSkills: unlocked('strength-1', 'energy-1', 'knowledge-1') })
    expect(evaluateAchievements(state, TODAY)).not.toContain('branch-master')
  })
})

describe('evaluateAchievements', () => {
  it('never returns an achievement that is already earned', () => {
    const state = makeState({ log: completions(1), achievements: [{ id: 'first-quest', date: '2026-11-01' }] })
    expect(evaluateAchievements(state, TODAY)).toEqual([])
  })

  it('returns several at once, in display order', () => {
    expect(evaluateAchievements(makeState({ log: completions(10) }), TODAY)).toEqual(['first-quest', 'quests-10'])
  })
})
