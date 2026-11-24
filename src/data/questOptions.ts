import type { Difficulty, QuestCategory, QuestKind } from '../types/game'

export const QUEST_CATEGORIES: readonly { key: QuestCategory; label: string }[] = [
  { key: 'fitness', label: 'Fitness' },
  { key: 'learning', label: 'Learning' },
  { key: 'productivity', label: 'Productivity' },
  { key: 'mental', label: 'Mental development' },
  { key: 'social', label: 'Social development' },
  { key: 'health', label: 'Health' },
  { key: 'discipline', label: 'Discipline' },
]

export const DIFFICULTIES: readonly { key: Difficulty; label: string }[] = [
  { key: 'easy', label: 'Easy' },
  { key: 'medium', label: 'Medium' },
  { key: 'hard', label: 'Hard' },
  { key: 'epic', label: 'Epic' },
]

export const QUEST_KINDS: readonly { key: QuestKind; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'one-time', label: 'One-time' },
]
