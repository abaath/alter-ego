import type { CompletionRecord, Quest } from '../types/game'

export const MAX_QUEST_TITLE_LENGTH = 60
export const MAX_QUEST_DESCRIPTION_LENGTH = 200

/** True if the log has a completion of this quest on `date`. */
export function isCompletedOn(quest: Quest, log: readonly CompletionRecord[], date: string): boolean {
  return log.some((entry) => entry.questId === quest.id && entry.date === date)
}

/**
 * Whether the quest can be completed on `today`.
 * Daily quests: once per local day. One-time quests: once ever.
 */
export function canComplete(quest: Quest, log: readonly CompletionRecord[], today: string): boolean {
  if (quest.kind === 'daily') {
    return !isCompletedOn(quest, log, today)
  }
  return !log.some((entry) => entry.questId === quest.id)
}

/** Trims, collapses whitespace and cuts to `max` characters without splitting emoji. */
function cleanText(input: string, max: number): string {
  const collapsed = input.trim().replace(/\s+/g, ' ')
  return Array.from(collapsed).slice(0, max).join('').trim()
}

/** Cleaned quest title, or '' if nothing is left. */
export function normalizeQuestTitle(input: string): string {
  return cleanText(input, MAX_QUEST_TITLE_LENGTH)
}

/** Cleaned quest description, or '' if nothing is left. */
export function normalizeQuestDescription(input: string): string {
  return cleanText(input, MAX_QUEST_DESCRIPTION_LENGTH)
}
