import { createContext } from 'react'
import type { AchievementId } from '../types/game'

export interface NotificationContextValue {
  notifyAchievements: (ids: readonly AchievementId[]) => void
  /** A plain message toast (save and storage notices). */
  notify: (message: string) => void
}

export const NotificationContext = createContext<NotificationContextValue | null>(null)
