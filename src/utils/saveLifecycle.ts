import { createDebouncedSaver } from './debouncedSave'

export interface SaveLifecycle<T> {
  /** The state may have changed: schedule a debounced save unless it is the state already handled. */
  changed: (state: T) => void
  /** Drop any pending save and adopt the next changed() state without saving it (another tab's save). */
  skipNext: () => void
  /** Remove the listeners and write any pending change (unmount; also React StrictMode's test unmount). */
  stop: () => void
}

interface SaveLifecycleOptions<T> {
  /** The state already on disk (just loaded, or current when remounting): never re-saved by itself. */
  initialState: T
  save: (state: T) => void
  windowTarget: EventTarget
  documentTarget: EventTarget
  isHidden: () => boolean
}

/**
 * Owns the debounced game save for one mount of GameProvider; DOM-free so it is tested in Node.
 * States are compared by reference, so a remount with the same state (StrictMode) never writes.
 */
export function startSaveLifecycle<T>({
  initialState,
  save,
  windowTarget,
  documentTarget,
  isHidden,
}: SaveLifecycleOptions<T>): SaveLifecycle<T> {
  let handled = initialState
  let adoptNext = false
  let stopped = false
  const saver = createDebouncedSaver(() => save(handled))

  const onPageHide = () => saver.flush()
  const onVisibility = () => {
    if (isHidden()) saver.flush()
  }
  windowTarget.addEventListener('pagehide', onPageHide)
  documentTarget.addEventListener('visibilitychange', onVisibility)

  return {
    changed(state) {
      if (stopped || state === handled) return
      handled = state
      if (adoptNext) {
        adoptNext = false
        return
      }
      saver.schedule()
    },
    skipNext() {
      saver.cancel()
      adoptNext = true
    },
    stop() {
      if (stopped) return
      stopped = true
      windowTarget.removeEventListener('pagehide', onPageHide)
      documentTarget.removeEventListener('visibilitychange', onVisibility)
      saver.flush()
    },
  }
}
