/** Delay after the last change before the game is saved. */
export const SAVE_DEBOUNCE_MS = 500

export interface DebouncedSaver {
  /** A change happened: save once things have been quiet for SAVE_DEBOUNCE_MS. */
  schedule: () => void
  /** Save a pending change right now (page hidden or closing). Does nothing if none is pending. */
  flush: () => void
  /** Drop a pending save. */
  cancel: () => void
}

/**
 * Debounces saving. It never retries on its own: if a write fails, the next change schedules
 * the next attempt. No DOM; the page-hide listeners live in GameProvider.
 */
export function createDebouncedSaver(save: () => void, delayMs: number = SAVE_DEBOUNCE_MS): DebouncedSaver {
  let timer: ReturnType<typeof setTimeout> | null = null

  function cancel() {
    if (timer !== null) clearTimeout(timer)
    timer = null
  }

  function run() {
    timer = null
    save()
  }

  return {
    schedule() {
      cancel()
      timer = setTimeout(run, delayMs)
    },
    flush() {
      if (timer === null) return
      cancel()
      save()
    },
    cancel,
  }
}
