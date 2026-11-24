import { ACHIEVEMENTS } from '../data/achievements'
import { ATTRIBUTES } from '../data/attributes'
import type { AchievementId, GameState } from '../types/game'
import { levelFromXp } from './level'
import { isCompletedOn } from './quests'
import { isBranchComplete } from './skills'
import { computeQuestStats } from './stats'

/** Every attribute starts at this value; "improve every attribute" means above it. */
export const STARTING_ATTRIBUTE_VALUE = 10

interface AchievementContext {
  state: GameState
  today: string
  totalCompleted: number
  bestStreak: number
  level: number
}

type AchievementRule = (context: AchievementContext) => boolean

export const ACHIEVEMENT_RULES: Readonly<Record<AchievementId, AchievementRule>> = {
  'first-quest': ({ totalCompleted }) => totalCompleted >= 1,
  'quests-10': ({ totalCompleted }) => totalCompleted >= 10,
  'quests-50': ({ totalCompleted }) => totalCompleted >= 50,
  'level-5': ({ level }) => level >= 5,
  'level-10': ({ level }) => level >= 10,
  'improve-every-attribute': ({ state }) =>
    Object.values(state.character.attributes).every((value) => value > STARTING_ATTRIBUTE_VALUE),
  'all-daily-quests': ({ state, today }) => {
    const dailies = state.quests.filter((quest) => quest.kind === 'daily')
    return dailies.length > 0 && dailies.every((quest) => isCompletedOn(quest, state.log, today))
  },
  'streak-7': ({ bestStreak }) => bestStreak >= 7,
  'streak-30': ({ bestStreak }) => bestStreak >= 30,
  'first-skill': ({ state }) => state.unlockedSkills.length >= 1,
  'branch-master': ({ state }) =>
    ATTRIBUTES.some((attribute) => isBranchComplete(attribute.key, state.unlockedSkills)),
}

/** Achievements whose rule is met on `today` and that have not been earned yet, in display order. */
export function evaluateAchievements(state: GameState, today: string): AchievementId[] {
  const earned = new Set(state.achievements.map((entry) => entry.id))
  const stats = computeQuestStats(state.log, today)
  const context: AchievementContext = {
    state,
    today,
    totalCompleted: stats.totalCompleted,
    bestStreak: stats.bestStreakDays,
    level: levelFromXp(state.character.totalXp),
  }
  return ACHIEVEMENTS.map((definition) => definition.id).filter(
    (id) => !earned.has(id) && ACHIEVEMENT_RULES[id](context),
  )
}
