import type { AchievementDefinition } from '../types/game'

/** The brief's nine achievements plus First Skill and Branch Master. Order is display order. */
export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  { id: 'first-quest', title: 'First Quest', description: 'Complete your first quest.' },
  { id: 'quests-10', title: 'Quest Regular', description: 'Complete 10 quests.' },
  { id: 'quests-50', title: 'Quest Veteran', description: 'Complete 50 quests.' },
  { id: 'level-5', title: 'Level 5', description: 'Reach level 5.' },
  { id: 'level-10', title: 'Level 10', description: 'Reach level 10.' },
  {
    id: 'improve-every-attribute',
    title: 'Well-Rounded',
    description: 'Raise every attribute above its starting value of 10.',
  },
  { id: 'all-daily-quests', title: 'Full Day', description: 'Complete every daily quest in one day.' },
  { id: 'streak-7', title: 'Week Streak', description: 'Complete a quest 7 days in a row.' },
  { id: 'streak-30', title: 'Month Streak', description: 'Complete a quest 30 days in a row.' },
  { id: 'first-skill', title: 'First Skill', description: 'Unlock your first skill.' },
  { id: 'branch-master', title: 'Branch Master', description: 'Unlock every skill in one branch.' },
]
