import { describe, expect, it } from 'vitest'
import type { AttributeValues } from '../types/character'
import type { Difficulty } from '../types/game'
import { REWARDS, applyAttributeGain, formatReward, rewardFor } from './rewards'

// [difficulty, expected XP, expected attribute points]
const rewardCases: Array<[Difficulty, number, number]> = [
  ['easy', 25, 1],
  ['medium', 50, 2],
  ['hard', 100, 3],
  ['epic', 200, 4],
]

describe('rewardFor', () => {
  it.each(rewardCases)('%s gives %d XP and +%d attribute points', (difficulty, xp, points) => {
    expect(rewardFor(difficulty)).toEqual({ xp, points })
  })

  it('covers exactly the four difficulties', () => {
    expect(Object.keys(REWARDS).sort()).toEqual(['easy', 'epic', 'hard', 'medium'])
  })
})

const base: AttributeValues = {
  strength: 10,
  discipline: 10,
  confidence: 10,
  energy: 10,
  knowledge: 10,
}

describe('applyAttributeGain', () => {
  it('adds points to the chosen attribute', () => {
    expect(applyAttributeGain(base, 'strength', 3).strength).toBe(13)
  })

  it('caps the attribute at 100', () => {
    expect(applyAttributeGain({ ...base, energy: 99 }, 'energy', 3).energy).toBe(100)
  })

  it('stays at 100 when already at the cap', () => {
    expect(applyAttributeGain({ ...base, energy: 100 }, 'energy', 4).energy).toBe(100)
  })

  it('leaves the other attributes untouched', () => {
    const result = applyAttributeGain(base, 'knowledge', 2)
    expect(result).toEqual({ ...base, knowledge: 12 })
  })

  it('does not change the original object', () => {
    applyAttributeGain(base, 'strength', 3)
    expect(base.strength).toBe(10)
  })
})

describe('formatReward', () => {
  it('shows XP and the attribute points gained', () => {
    expect(formatReward(50, 2, 'Knowledge')).toBe('+50 XP · +2 Knowledge')
  })

  it('shows "is maxed" instead of +0 when no points were gained', () => {
    expect(formatReward(50, 0, 'Discipline')).toBe('+50 XP · Discipline is maxed')
  })

  it('never shows "+0"', () => {
    expect(formatReward(200, 0, 'Strength')).not.toContain('+0')
  })
})
