import { describe, expect, it } from 'vitest'
import { titleForLevel } from './titles'

// [test name, level, expected title]
const cases: Array<[string, number, string]> = [
  ['level 1 is Novice Seeker', 1, 'Novice Seeker'],
  ['level 2 is still Novice Seeker', 2, 'Novice Seeker'],
  ['level 3 becomes Apprentice', 3, 'Apprentice'],
  ['level 4 is still Apprentice', 4, 'Apprentice'],
  ['level 5 becomes Adept', 5, 'Adept'],
  ['level 9 is still Adept', 9, 'Adept'],
  ['level 10 becomes Champion', 10, 'Champion'],
  ['level 14 is still Champion', 14, 'Champion'],
  ['level 15 becomes Master', 15, 'Master'],
  ['level 19 is still Master', 19, 'Master'],
  ['level 20 becomes Legend', 20, 'Legend'],
  ['a very high level is Legend', 250, 'Legend'],
  ['level 0 falls back to Novice Seeker', 0, 'Novice Seeker'],
  ['NaN falls back to Novice Seeker', Number.NaN, 'Novice Seeker'],
  ['Infinity falls back to Novice Seeker', Number.POSITIVE_INFINITY, 'Novice Seeker'],
]

describe('titleForLevel', () => {
  it.each(cases)('%s', (_name, level, expected) => {
    expect(titleForLevel(level)).toBe(expected)
  })
})
