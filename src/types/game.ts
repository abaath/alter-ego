import type { AttributeKey, Character } from './character'

export type Difficulty = 'easy' | 'medium' | 'hard' | 'epic'

export type QuestKind = 'daily' | 'one-time'

export type QuestCategory =
  | 'fitness'
  | 'learning'
  | 'productivity'
  | 'mental'
  | 'social'
  | 'health'
  | 'discipline'

export interface Quest {
  id: string
  title: string
  description?: string
  category: QuestCategory
  attribute: AttributeKey
  difficulty: Difficulty
  kind: QuestKind
}

/** One completed quest on one local date (YYYY-MM-DD). */
export interface CompletionRecord {
  questId: string
  date: string
  xp: number
  attribute: AttributeKey
  points: number
}

export interface GameState {
  character: Character
  quests: Quest[]
  log: CompletionRecord[]
}
