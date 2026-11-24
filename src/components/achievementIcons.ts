import {
  Award,
  CalendarCheck,
  Flag,
  Flame,
  ListChecks,
  Medal,
  Network,
  Sprout,
  Star,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { AchievementId } from '../types/game'

/** One Lucide icon per achievement (no emoji). */
export const ACHIEVEMENT_ICONS: Readonly<Record<AchievementId, LucideIcon>> = {
  'first-quest': Flag,
  'quests-10': ListChecks,
  'quests-50': Medal,
  'level-5': Star,
  'level-10': Award,
  'improve-every-attribute': TrendingUp,
  'all-daily-quests': CalendarCheck,
  'streak-7': Flame,
  'streak-30': Trophy,
  'first-skill': Sprout,
  'branch-master': Network,
}
