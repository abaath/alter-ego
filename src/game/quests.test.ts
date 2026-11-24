import { describe, expect, it } from 'vitest'
import type { CompletionRecord, Quest } from '../types/game'
import {
  MAX_QUEST_DESCRIPTION_LENGTH,
  MAX_QUEST_TITLE_LENGTH,
  canComplete,
  isCompletedOn,
  normalizeQuestDescription,
  normalizeQuestTitle,
} from './quests'

const daily: Quest = {
  id: 'q-daily',
  title: 'Read for 20 minutes',
  category: 'learning',
  attribute: 'knowledge',
  difficulty: 'medium',
  kind: 'daily',
}

const oneTime: Quest = {
  id: 'q-once',
  title: 'Introduce yourself to someone new',
  category: 'social',
  attribute: 'confidence',
  difficulty: 'medium',
  kind: 'one-time',
}

function record(questId: string, date: string): CompletionRecord {
  return { questId, date, xp: 50, attribute: 'knowledge', points: 2 }
}

describe('isCompletedOn', () => {
  it('is true when the log has this quest on that date', () => {
    expect(isCompletedOn(daily, [record('q-daily', '2026-11-23')], '2026-11-23')).toBe(true)
  })

  it('is false for a different date', () => {
    expect(isCompletedOn(daily, [record('q-daily', '2026-11-22')], '2026-11-23')).toBe(false)
  })

  it('ignores completions of other quests', () => {
    expect(isCompletedOn(daily, [record('q-other', '2026-11-23')], '2026-11-23')).toBe(false)
  })
})

describe('canComplete', () => {
  it('allows a daily quest that has never been done', () => {
    expect(canComplete(daily, [], '2026-11-23')).toBe(true)
  })

  it('blocks a daily quest already done today', () => {
    expect(canComplete(daily, [record('q-daily', '2026-11-23')], '2026-11-23')).toBe(false)
  })

  it('allows the same daily quest again the next day', () => {
    expect(canComplete(daily, [record('q-daily', '2026-11-23')], '2026-11-24')).toBe(true)
  })

  it('allows a one-time quest that has never been done', () => {
    expect(canComplete(oneTime, [], '2026-11-23')).toBe(true)
  })

  it('blocks a one-time quest forever after it is done', () => {
    expect(canComplete(oneTime, [record('q-once', '2026-11-01')], '2026-11-23')).toBe(false)
  })

  it('is not blocked by completions of other quests', () => {
    expect(canComplete(oneTime, [record('q-daily', '2026-11-23')], '2026-11-23')).toBe(true)
  })
})

describe('limits', () => {
  it('titles are limited to 60 characters', () => {
    expect(MAX_QUEST_TITLE_LENGTH).toBe(60)
  })

  it('descriptions are limited to 200 characters', () => {
    expect(MAX_QUEST_DESCRIPTION_LENGTH).toBe(200)
  })
})

// [test name, input, expected]
const titleCases: Array<[string, string, string]> = [
  ['trims spaces around the title', '  Read  ', 'Read'],
  ['collapses repeated inner spaces', 'Read   for   20 minutes', 'Read for 20 minutes'],
  ['returns empty for an empty title', '', ''],
  ['returns empty for spaces only', '    ', ''],
  ['cuts a 70-character title to 60', 'a'.repeat(70), 'a'.repeat(60)],
  ['leaves no trailing space after cutting', 'a'.repeat(59) + ' b', 'a'.repeat(59)],
  ['does not split emoji when cutting', '😀'.repeat(70), '😀'.repeat(60)],
]

describe('normalizeQuestTitle', () => {
  it.each(titleCases)('%s', (_name, input, expected) => {
    expect(normalizeQuestTitle(input)).toBe(expected)
  })
})

// [test name, input, expected]
const descriptionCases: Array<[string, string, string]> = [
  ['trims and collapses spaces, including line breaks', '  Go for\n  a run  ', 'Go for a run'],
  ['returns empty for an empty description', '', ''],
  ['returns empty for spaces only', '   ', ''],
  ['cuts a 250-character description to 200', 'b'.repeat(250), 'b'.repeat(200)],
]

describe('normalizeQuestDescription', () => {
  it.each(descriptionCases)('%s', (_name, input, expected) => {
    expect(normalizeQuestDescription(input)).toBe(expected)
  })
})
