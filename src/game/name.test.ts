import { describe, expect, it } from 'vitest'
import { MAX_NAME_LENGTH, normalizeName } from './name'

describe('MAX_NAME_LENGTH', () => {
  it('is 24', () => {
    expect(MAX_NAME_LENGTH).toBe(24)
  })
})

// [test name, input, previous name, expected result]
const cases: Array<[string, string, string, string]> = [
  ['trims spaces around the name', '  AK  ', 'AK', 'AK'],
  ['collapses repeated inner spaces', 'Ada   Lovelace', 'AK', 'Ada Lovelace'],
  ['keeps the previous name when input is empty', '', 'AK', 'AK'],
  ['keeps the previous name when input is only spaces', '    ', 'AK', 'AK'],
  ['cuts a 30-character name to 24', 'a'.repeat(30), 'AK', 'a'.repeat(24)],
  ['leaves no trailing space after cutting', 'a'.repeat(23) + ' b', 'AK', 'a'.repeat(23)],
  ['does not split emoji when cutting', '😀'.repeat(30), 'AK', '😀'.repeat(24)],
]

describe('normalizeName', () => {
  it.each(cases)('%s', (_name, input, previous, expected) => {
    expect(normalizeName(input, previous)).toBe(expected)
  })
})
