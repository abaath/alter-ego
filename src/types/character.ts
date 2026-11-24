export type AttributeKey =
  | 'strength'
  | 'discipline'
  | 'confidence'
  | 'energy'
  | 'knowledge'

export interface AttributeDefinition {
  key: AttributeKey
  label: string
  description: string
}

export type AttributeValues = Record<AttributeKey, number>

export interface Character {
  name: string
  title: string
  totalXp: number
  attributes: AttributeValues
}

export interface QuestStats {
  totalCompleted: number
  completedThisWeek: number
  currentStreakDays: number
  bestStreakDays: number
}
