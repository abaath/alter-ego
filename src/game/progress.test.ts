import { describe, expect, it } from 'vitest'
import { progressPercent } from './progress'

// [test name, current, max, expected percent]
const cases: Array<[string, number, number, number]> = [
  ['250 of 500 returns 50 (sample XP bar)', 250, 500, 50],
  ['42 of 100 returns 42 (attribute bar)', 42, 100, 42],
  ['0 of 500 returns 0 (empty)', 0, 500, 0],
  ['600 of 500 returns 100 (capped at full)', 600, 500, 100],
  ['-5 of 100 returns 0 (negative capped at empty)', -5, 100, 0],
  ['10 of 0 returns 0 (no divide by zero)', 10, 0, 0],
  ['NaN current returns 0', Number.NaN, 100, 0],
  ['Infinity current returns 0', Number.POSITIVE_INFINITY, 100, 0],
]

describe('progressPercent', () => {
  it.each(cases)('%s', (_name, current, max, expected) => {
    expect(progressPercent(current, max)).toBe(expected)
  })
})
