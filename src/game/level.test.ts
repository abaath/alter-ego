import { describe, expect, it } from 'vitest'
import { XP_PER_LEVEL, levelFromXp, levelsGained, xpIntoLevel } from './level'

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

// [test name, old total XP, new total XP, expected levels gained]
const gainedCases: Array<[string, number, number, number]> = [
  ['no level change within a level', 0, 499, 0],
  ['one level exactly on the boundary', 499, 500, 1],
  ['one level from a normal quest', 480, 505, 1],
  ['several levels at once (level 1 to level 4)', 450, 1550, 3],
  ['no change when XP is unchanged', 1250, 1250, 0],
  ['never negative when XP goes down', 1250, 100, 0],
  ['invalid old XP is treated as 0', Number.NaN, 1000, 2],
]

describe('levelsGained', () => {
  it.each(gainedCases)('%s', (_name, oldXp, newXp, expected) => {
    expect(levelsGained(oldXp, newXp)).toBe(expected)
  })
})
