import { describe, expect, it } from 'vitest'
import { evolutionStage } from './evolution'

// [test name, level, expected stage]
const cases: Array<[string, number, number]> = [
  ['level 1 is stage 1', 1, 1],
  ['level 4 is still stage 1', 4, 1],
  ['level 5 is stage 2', 5, 2],
  ['level 9 is still stage 2', 9, 2],
  ['level 10 is stage 3', 10, 3],
  ['level 14 is still stage 3', 14, 3],
  ['level 15 is stage 4', 15, 4],
  ['a very high level stays stage 4', 99, 4],
  ['level 0 falls back to stage 1', 0, 1],
  ['NaN falls back to stage 1', Number.NaN, 1],
  ['Infinity falls back to stage 1', Number.POSITIVE_INFINITY, 1],
]

describe('evolutionStage', () => {
  it.each(cases)('%s', (_name, level, expected) => {
    expect(evolutionStage(level)).toBe(expected)
  })
})
