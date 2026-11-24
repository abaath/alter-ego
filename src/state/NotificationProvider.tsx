import { useCallback, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AchievementToasts } from '../components/AchievementToasts'
import type { ToastItem } from '../components/AchievementToasts'
import type { AchievementId } from '../types/game'
import { NotificationContext } from './notificationContext'

interface NotificationProviderProps {
  children: ReactNode
}

/** Holds the toast queue (achievements and plain messages) so toasts show on whichever tab is open. */
export function NotificationProvider({ children }: NotificationProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextKey = useRef(0)

  const notifyAchievements = useCallback((ids: readonly AchievementId[]) => {
    if (ids.length === 0) return
    const items = ids.map((id) => {
      nextKey.current += 1
      return { key: nextKey.current, kind: 'achievement' as const, id }
    })
    setToasts((previous) => [...previous, ...items])
  }, [])

  const notify = useCallback((message: string) => {
    nextKey.current += 1
    const item: ToastItem = { key: nextKey.current, kind: 'message', text: message }
    // The same notice is never stacked twice while it is still on screen.
    setToasts((previous) =>
      previous.some((toast) => toast.kind === 'message' && toast.text === message) ? previous : [...previous, item],
    )
  }, [])

  const dismiss = useCallback((key: number) => {
    setToasts((previous) => previous.filter((toast) => toast.key !== key))
  }, [])

  const value = useMemo(() => ({ notifyAchievements, notify }), [notifyAchievements, notify])

  return (
    <NotificationContext value={value}>
      {children}
      <AchievementToasts toasts={toasts} onDismiss={dismiss} />
    </NotificationContext>
  )
}
