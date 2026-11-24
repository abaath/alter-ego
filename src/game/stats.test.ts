import { describe, expect, it } from 'vitest'
import type { CompletionRecord } from '../types/game'
import { computeQuestStats } from './stats'

function logOn(...dates: string[]): CompletionRecord[] {
  return dates.map((date, index) => ({
    questId: `q-${index}`,
    date,
    xp: 25,
    attribute: 'energy',
    points: 1,
  }))
}

describe('computeQuestStats', () => {
  it('returns all zeros for an empty log', () => {
    expect(computeQuestStats([], '2026-11-23')).toEqual({
      totalCompleted: 0,
      completedThisWeek: 0,
      currentStreakDays: 0,
      bestStreakDays: 0,
    })
  })

  it('counts every completion in the total, including several on one day', () => {
    expect(computeQuestStats(logOn('2026-11-23', '2026-11-23', '2026-11-20'), '2026-11-23').totalCompleted).toBe(3)
  })

  describe('completed this week (weeks start on Monday)', () => {
    it('counts Monday to today and excludes the previous Sunday', () => {
      const log = logOn('2026-11-22', '2026-11-23', '2026-11-25')
      expect(computeQuestStats(log, '2026-11-25').completedThisWeek).toBe(2)
    })

    it('on Sunday, still counts back to that Monday', () => {
      const log = logOn('2026-11-22', '2026-11-23', '2026-11-29')
      expect(computeQuestStats(log, '2026-11-29').completedThisWeek).toBe(2)
    })

    it('on Monday, starts a new week', () => {
      const log = logOn('2026-11-29', '2026-11-30')
      expect(computeQuestStats(log, '2026-11-30').completedThisWeek).toBe(1)
    })
  })

  describe('current streak', () => {
    it('counts consecutive days ending today', () => {
      const log = logOn('2026-11-21', '2026-11-22', '2026-11-23')
      expect(computeQuestStats(log, '2026-11-23').currentStreakDays).toBe(3)
    })

    it('counts several completions on one day as one streak day', () => {
      const log = logOn('2026-11-22', '2026-11-23', '2026-11-23', '2026-11-23')
      expect(computeQuestStats(log, '2026-11-23').currentStreakDays).toBe(2)
    })

    it('is not broken yet if the last completion was yesterday', () => {
      const log = logOn('2026-11-21', '2026-11-22')
      expect(computeQuestStats(log, '2026-11-23').currentStreakDays).toBe(2)
    })

    it('is 0 if the last completion was two days ago', () => {
      const log = logOn('2026-11-20', '2026-11-21')
      expect(computeQuestStats(log, '2026-11-23').currentStreakDays).toBe(0)
    })

    it('stops at a gap', () => {
      const log = logOn('2026-11-19', '2026-11-20', '2026-11-22', '2026-11-23')
      expect(computeQuestStats(log, '2026-11-23').currentStreakDays).toBe(2)
    })

    it('continues across a month end and the DST change', () => {
      const log = logOn('2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02')
      expect(computeQuestStats(log, '2026-11-02').currentStreakDays).toBe(4)
    })

    it('works when the log is out of order', () => {
      const log = logOn('2026-11-23', '2026-11-21', '2026-11-22')
      expect(computeQuestStats(log, '2026-11-23').currentStreakDays).toBe(3)
    })
  })

  describe('best streak', () => {
    it('finds the longest run, even if it ended in the past', () => {
      const log = logOn(
        '2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05',
        '2026-11-20', '2026-11-21', '2026-11-22',
      )
      const stats = computeQuestStats(log, '2026-11-22')
      expect(stats.bestStreakDays).toBe(5)
      expect(stats.currentStreakDays).toBe(3)
    })

    it('includes the current run when it is the longest', () => {
      const log = logOn('2026-11-10', '2026-11-21', '2026-11-22', '2026-11-23')
      expect(computeQuestStats(log, '2026-11-23').bestStreakDays).toBe(3)
    })
  })

  it('ignores completions dated after today for the week and streaks', () => {
    const log = logOn('2026-11-23', '2026-11-24')
    const stats = computeQuestStats(log, '2026-11-23')
    expect(stats.completedThisWeek).toBe(1)
    expect(stats.currentStreakDays).toBe(1)
    expect(stats.bestStreakDays).toBe(1)
  })
})
