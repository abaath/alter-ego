import { describe, expect, it } from 'vitest'
import { addDays, isDateKey, startOfWeek, toDateKey } from './dates'

describe('test time zone', () => {
  it('is forced to America/Los_Angeles by vite.config.ts', () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe('America/Los_Angeles')
  })
})

describe('toDateKey', () => {
  it('uses the local date late in the evening, not the UTC date', () => {
    const lateEvening = new Date(2026, 10, 23, 23, 30) // 23 Nov 2026, 11:30 pm local
    expect(lateEvening.toISOString().slice(0, 10)).toBe('2026-11-24') // UTC is already the next day
    expect(toDateKey(lateEvening)).toBe('2026-11-23')
  })

  it('rolls over just after local midnight', () => {
    expect(toDateKey(new Date(2026, 10, 24, 0, 5))).toBe('2026-11-24')
  })

  it('pads single-digit months and days', () => {
    expect(toDateKey(new Date(2026, 0, 5, 9))).toBe('2026-01-05')
  })
})

// [test name, start key, days to add, expected key]
const addCases: Array<[string, string, number, string]> = [
  ['adding 0 returns the same day', '2026-11-23', 0, '2026-11-23'],
  ['crosses a month end', '2026-01-31', 1, '2026-02-01'],
  ['crosses a year end', '2026-12-31', 1, '2027-01-01'],
  ['reaches a leap day', '2028-02-28', 1, '2028-02-29'],
  ['skips 29 Feb in a non-leap year', '2027-02-28', 1, '2027-03-01'],
  ['goes backwards across a month start', '2026-03-01', -1, '2026-02-28'],
  ['DST spring forward: day before the change', '2026-03-07', 1, '2026-03-08'],
  ['DST spring forward: day of the change', '2026-03-08', 1, '2026-03-09'],
  ['DST fall back: day before the change', '2026-10-31', 1, '2026-11-01'],
  ['DST fall back: day of the change (25-hour day)', '2026-11-01', 1, '2026-11-02'],
  ['DST fall back: going backwards over the change', '2026-11-02', -1, '2026-11-01'],
]

describe('addDays', () => {
  it.each(addCases)('%s', (_name, start, days, expected) => {
    expect(addDays(start, days)).toBe(expected)
  })
})

// [test name, key, expected Monday]
const weekCases: Array<[string, string, string]> = [
  ['Monday returns itself', '2026-11-23', '2026-11-23'],
  ['Wednesday returns that Monday', '2026-11-25', '2026-11-23'],
  ['Sunday belongs to the week that started on Monday', '2026-11-29', '2026-11-23'],
  ['crosses back into the previous month', '2026-12-02', '2026-11-30'],
  ['Sunday on the DST fall-back day', '2026-11-01', '2026-10-26'],
]

describe('startOfWeek (weeks start on Monday)', () => {
  it.each(weekCases)('%s', (_name, key, expected) => {
    expect(startOfWeek(key)).toBe(expected)
  })
})

// [test name, value, expected]
const validCases: Array<[string, string, boolean]> = [
  ['accepts a real date', '2026-11-23', true],
  ['accepts a leap day', '2028-02-29', true],
  ['rejects 29 Feb in a non-leap year', '2027-02-29', false],
  ['rejects 30 February', '2026-02-30', false],
  ['rejects month 13', '2026-13-01', false],
  ['rejects missing zero padding', '2026-2-3', false],
  ['rejects text', 'hello', false],
  ['rejects an empty string', '', false],
]

describe('isDateKey', () => {
  it.each(validCases)('%s', (_name, value, expected) => {
    expect(isDateKey(value)).toBe(expected)
  })
})
