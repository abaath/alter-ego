import { useEffect, useState } from 'react'
import { toDateKey } from '../game/dates'

const CHECK_INTERVAL_MS = 60_000

/**
 * Today's local date key (YYYY-MM-DD), rechecked every minute so it rolls over at midnight, and
 * straight away when the tab becomes visible again (e.g. a laptop waking up the next morning).
 */
export function useToday(): string {
  const [today, setToday] = useState(() => toDateKey(new Date()))

  useEffect(() => {
    const recheck = () => setToday(toDateKey(new Date()))
    const onVisibility = () => {
      if (document.visibilityState === 'visible') recheck()
    }
    const timer = setInterval(recheck, CHECK_INTERVAL_MS)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return today
}
