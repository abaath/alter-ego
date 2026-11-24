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

export interface Skill {
  id: string
  name: string
  description: string
  attribute: AttributeKey
  tier: 1 | 2 | 3
  requiredValue: number
  prerequisite?: string
}

export type SkillStatus = 'locked' | 'available' | 'unlocked'

export interface SkillState {
  status: SkillStatus
  reason?: string
}

export type AchievementId =
  | 'first-quest'
  | 'quests-10'
  | 'quests-50'
  | 'level-5'
  | 'level-10'
  | 'improve-every-attribute'
  | 'all-daily-quests'
  | 'streak-7'
  | 'streak-30'
  | 'first-skill'
  | 'branch-master'

export interface AchievementDefinition {
  id: AchievementId
  title: string
  description: string
}

/** A skill unlocked or an achievement earned on a local date (YYYY-MM-DD). */
export interface UnlockedSkill {
  id: string
  date: string
}

export interface EarnedAchievement {
  id: AchievementId
  date: string
}

export interface GameState {
  character: Character
  quests: Quest[]
  log: CompletionRecord[]
  unlockedSkills: UnlockedSkill[]
  achievements: EarnedAchievement[]
}
