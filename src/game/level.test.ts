import { describe, expect, it } from 'vitest'
import { XP_PER_LEVEL, levelFromXp, xpIntoLevel } from './level'

// [totalXp, expected level, expected XP into level]
const cases: Array<[number, number, number]> = [
  [0, 1, 0], // starting point
  [499, 1, 499], // just under a level
  [500, 2, 0], // exactly on a level boundary
  [1250, 3, 250], // the sample character
  [-10, 1, 0], // negative is treated as 0
  [1250.7, 3, 250], // decimals are rounded down
  [Number.NaN, 1, 0], // not a number is treated as 0
  [Number.POSITIVE_INFINITY, 1, 0], // Infinity is treated as 0
]

describe('XP_PER_LEVEL', () => {
  it('is 500', () => {
    expect(XP_PER_LEVEL).toBe(500)
  })
})

describe('levelFromXp', () => {
  it.each(cases)('totalXp %d -> level %d', (totalXp, level) => {
    expect(levelFromXp(totalXp)).toBe(level)
  })
})

describe('xpIntoLevel', () => {
  const intoCases = cases.map(([totalXp, , into]) => [totalXp, into])
  it.each(intoCases)('totalXp %d -> %d XP into level', (totalXp, into) => {
    expect(xpIntoLevel(totalXp)).toBe(into)
  })
})
