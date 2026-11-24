import { useEffect, useState } from 'react'
import { toDateKey } from '../game/dates'

const CHECK_INTERVAL_MS = 60_000

/** Today's local date key (YYYY-MM-DD), rechecked every minute so it rolls over at midnight. */
export function useToday(): string {
  const [today, setToday] = useState(() => toDateKey(new Date()))

  useEffect(() => {
    const timer = setInterval(() => setToday(toDateKey(new Date())), CHECK_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [])

  return today
}
