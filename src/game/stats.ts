import type { QuestStats } from '../types/character'
import type { CompletionRecord } from '../types/game'
import { addDays, startOfWeek } from './dates'

/**
 * Quest statistics from the completion log, as of `today` (YYYY-MM-DD).
 * Completions dated after today are ignored for the week and streaks.
 */
export function computeQuestStats(log: readonly CompletionRecord[], today: string): QuestStats {
  const pastDates = log.map((entry) => entry.date).filter((date) => date <= today)
  const weekStart = startOfWeek(today)
  const days = new Set(pastDates)

  return {
    totalCompleted: log.length,
    completedThisWeek: pastDates.filter((date) => date >= weekStart).length,
    currentStreakDays: currentStreak(days, today),
    bestStreakDays: bestStreak(days),
  }
}

/** Consecutive days ending today, or ending yesterday if nothing is done yet today. */
function currentStreak(days: ReadonlySet<string>, today: string): number {
  let day = days.has(today) ? today : addDays(today, -1)
  let count = 0
  while (days.has(day)) {
    count += 1
    day = addDays(day, -1)
  }
  return count
}

/** Longest run of consecutive days in the set. */
function bestStreak(days: ReadonlySet<string>): number {
  const sorted = [...days].sort()
  let best = 0
  let run = 0
  let previous: string | null = null
  for (const day of sorted) {
    run = previous !== null && addDays(previous, 1) === day ? run + 1 : 1
    best = Math.max(best, run)
    previous = day
  }
  return best
}
