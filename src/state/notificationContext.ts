import { createContext } from 'react'
import type { AchievementId } from '../types/game'

export interface NotificationContextValue {
  notifyAchievements: (ids: readonly AchievementId[]) => void
}

export const NotificationContext = createContext<NotificationContextValue | null>(null)
