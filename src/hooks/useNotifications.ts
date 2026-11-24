import { useContext } from 'react'
import { NotificationContext } from '../state/notificationContext'
import type { NotificationContextValue } from '../state/notificationContext'

/** Achievement notifications. Must be used inside <NotificationProvider>. */
export function useNotifications(): NotificationContextValue {
  const value = useContext(NotificationContext)
  if (value === null) {
    throw new Error('useNotifications must be used inside <NotificationProvider>')
  }
  return value
}
