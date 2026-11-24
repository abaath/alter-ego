import { useCallback, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AchievementToasts } from '../components/AchievementToasts'
import type { ToastItem } from '../components/AchievementToasts'
import type { AchievementId } from '../types/game'
import { NotificationContext } from './notificationContext'

interface NotificationProviderProps {
  children: ReactNode
}

/** Holds the achievement toast queue so toasts show on whichever tab is open. */
export function NotificationProvider({ children }: NotificationProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextKey = useRef(0)

  const notifyAchievements = useCallback((ids: readonly AchievementId[]) => {
    if (ids.length === 0) return
    const items = ids.map((id) => {
      nextKey.current += 1
      return { key: nextKey.current, id }
    })
    setToasts((previous) => [...previous, ...items])
  }, [])

  const dismiss = useCallback((key: number) => {
    setToasts((previous) => previous.filter((toast) => toast.key !== key))
  }, [])

  const value = useMemo(() => ({ notifyAchievements }), [notifyAchievements])

  return (
    <NotificationContext value={value}>
      {children}
      <AchievementToasts toasts={toasts} onDismiss={dismiss} />
    </NotificationContext>
  )
}
