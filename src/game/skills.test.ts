import { describe, expect, it } from 'vitest'
import { ATTRIBUTES } from '../data/attributes'
import { SKILLS, TIER_REQUIREMENTS } from '../data/skills'
import type { AttributeValues } from '../types/character'
import type { GameState, Skill } from '../types/game'
import { canUnlockSkill, getSkill, isBranchComplete, skillPointsAvailable, skillState } from './skills'

function skill(id: string): Skill {
  const found = SKILLS.find((candidate) => candidate.id === id)
  if (!found) throw new Error(`missing skill ${id}`)
  return found
}

function makeState(options: { totalXp: number; strength: number; unlocked?: string[] }): GameState {
  const attributes: AttributeValues = {
    strength: options.strength,
    discipline: 10,
    confidence: 10,
    energy: 10,
    knowledge: 10,
  }
  return {
    character: { name: 'AK', totalXp: options.totalXp, attributes },
    quests: [],
    log: [],
    unlockedSkills: (options.unlocked ?? []).map((id) => ({ id, date: '2026-11-23' })),
    achievements: [],
  }
}

describe('skillPointsAvailable (1 point per level after level 1)', () => {
  // [test name, level, unlocked count, expected points]
  const cases: Array<[string, number, number, number]> = [
    ['level 1 has no points', 1, 0, 0],
    ['level 2 has 1 point', 2, 0, 1],
    ['level 5 has 4 points', 5, 0, 4],
    ['spending points reduces them', 5, 3, 1],
    ['never negative', 2, 3, 0],
    ['invalid level gives 0', Number.NaN, 0, 0],
  ]
  it.each(cases)('%s', (_name, level, unlocked, expected) => {
    expect(skillPointsAvailable(level, unlocked)).toBe(expected)
  })
})

describe('skillState', () => {
  it('tier 1 is available with the attribute and a point', () => {
    expect(skillState(skill('strength-1'), makeState({ totalXp: 500, strength: 15 }))).toEqual({
      status: 'available',
    })
  })

  it('is locked one point below the attribute requirement', () => {
    expect(skillState(skill('strength-1'), makeState({ totalXp: 500, strength: 14 }))).toEqual({
      status: 'locked',
      reason: 'Needs Strength 15',
    })
  })

  it('is locked when there are no skill points', () => {
    expect(skillState(skill('strength-1'), makeState({ totalXp: 0, strength: 15 }))).toEqual({
      status: 'locked',
      reason: 'Needs 1 skill point',
    })
  })

  it('is locked without its prerequisite skill', () => {
    expect(skillState(skill('strength-2'), makeState({ totalXp: 1000, strength: 25 }))).toEqual({
      status: 'locked',
      reason: 'Requires Conditioned',
    })
  })

  it('reports the missing prerequisite before a low attribute', () => {
    expect(skillState(skill('strength-2'), makeState({ totalXp: 1000, strength: 10 })).reason).toBe(
      'Requires Conditioned',
    )
  })

  it('tier 2 is available with the prerequisite, the attribute and a spare point', () => {
    const state = makeState({ totalXp: 1000, strength: 25, unlocked: ['strength-1'] })
    expect(skillState(skill('strength-2'), state)).toEqual({ status: 'available' })
  })

  it('tier 2 is locked one point below its requirement', () => {
    const state = makeState({ totalXp: 1000, strength: 24, unlocked: ['strength-1'] })
    expect(skillState(skill('strength-2'), state)).toEqual({
      status: 'locked',
      reason: 'Needs Strength 25',
    })
  })

  it('is unlocked once spent, with no reason', () => {
    const state = makeState({ totalXp: 500, strength: 15, unlocked: ['strength-1'] })
    expect(skillState(skill('strength-1'), state)).toEqual({ status: 'unlocked' })
  })
})

describe('canUnlockSkill', () => {
  it('is true only when the skill is available', () => {
    expect(canUnlockSkill(skill('strength-1'), makeState({ totalXp: 500, strength: 15 }))).toBe(true)
    expect(canUnlockSkill(skill('strength-1'), makeState({ totalXp: 0, strength: 15 }))).toBe(false)
    expect(
      canUnlockSkill(skill('strength-1'), makeState({ totalXp: 500, strength: 15, unlocked: ['strength-1'] })),
    ).toBe(false)
  })
})

describe('getSkill', () => {
  it('finds a skill by id', () => {
    expect(getSkill('knowledge-3')?.name).toBe('Sage')
  })

  it('returns undefined for an unknown id', () => {
    expect(getSkill('nope')).toBeUndefined()
  })
})

describe('isBranchComplete', () => {
  const entries = (ids: string[]) => ids.map((id) => ({ id, date: '2026-11-23' }))

  it('is false with two of three tiers', () => {
    expect(isBranchComplete('strength', entries(['strength-1', 'strength-2']))).toBe(false)
  })

  it('is true with all three tiers of one branch', () => {
    expect(isBranchComplete('strength', entries(['strength-1', 'strength-2', 'strength-3']))).toBe(true)
  })

  it('is false with three skills spread across branches', () => {
    expect(isBranchComplete('strength', entries(['strength-1', 'energy-1', 'knowledge-1']))).toBe(false)
  })
})

describe('skill tree data', () => {
  it('has 15 skills with unique ids', () => {
    expect(SKILLS).toHaveLength(15)
    expect(new Set(SKILLS.map((s) => s.id)).size).toBe(15)
  })

  it('has exactly tiers 1, 2 and 3 in every attribute branch', () => {
    for (const attribute of ATTRIBUTES) {
      const tiers = SKILLS.filter((s) => s.attribute === attribute.key).map((s) => s.tier).sort()
      expect(tiers).toEqual([1, 2, 3])
    }
  })

  it('uses the tier requirements 15, 25 and 40', () => {
    expect(TIER_REQUIREMENTS).toEqual({ 1: 15, 2: 25, 3: 40 })
    for (const s of SKILLS) {
      expect(s.requiredValue).toBe(TIER_REQUIREMENTS[s.tier])
    }
  })

  it('tier 1 has no prerequisite; tiers 2 and 3 need the previous tier of the same branch', () => {
    for (const s of SKILLS) {
      if (s.tier === 1) {
        expect(s.prerequisite).toBeUndefined()
      } else {
        const prerequisite = SKILLS.find((candidate) => candidate.id === s.prerequisite)
        expect(prerequisite?.attribute).toBe(s.attribute)
        expect(prerequisite?.tier).toBe(s.tier - 1)
      }
    }
  })

  it('has no prerequisite loops', () => {
    for (const s of SKILLS) {
      const seen = new Set<string>()
      let current: Skill | undefined = s
      while (current?.prerequisite) {
        expect(seen.has(current.id)).toBe(false)
        seen.add(current.id)
        current = SKILLS.find((candidate) => candidate.id === current?.prerequisite)
      }
    }
  })
})
