import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startSaveLifecycle } from './saveLifecycle'

/** Stand-ins for window and document; Node has EventTarget built in. */
function setup<T>(initialState: T) {
  const windowTarget = new EventTarget()
  const documentTarget = new EventTarget()
  let hidden = false
  const save = vi.fn<(state: T) => void>()
  const start = (state: T = initialState) =>
    startSaveLifecycle({ initialState: state, save, windowTarget, documentTarget, isHidden: () => hidden })
  return {
    save,
    start,
    windowTarget,
    documentTarget,
    setHidden: (value: boolean) => {
      hidden = value
    },
  }
}

const loaded = { id: 'loaded' }
const changed1 = { id: 'changed-1' }
const changed2 = { id: 'changed-2' }

describe('startSaveLifecycle', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('does not write the state it was started with (just loaded)', () => {
    const { save, start } = setup(loaded)
    const lifecycle = start()
    lifecycle.changed(loaded)
    vi.advanceTimersByTime(5000)
    expect(save).not.toHaveBeenCalled()
  })

  it('a state change right after mount plus 500 ms of fake time produces exactly one write', () => {
    const { save, start } = setup(loaded)
    const lifecycle = start()
    lifecycle.changed(loaded)
    lifecycle.changed(changed1)
    vi.advanceTimersByTime(499)
    expect(save).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(save).toHaveBeenCalledTimes(1)
    expect(save).toHaveBeenLastCalledWith(changed1)
    vi.advanceTimersByTime(5000)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it("StrictMode's mount, unmount, remount does not write anything extra", () => {
    const { save, start } = setup(loaded)
    const first = start()
    first.changed(loaded)
    first.stop()
    const second = start(loaded)
    second.changed(loaded)
    vi.advanceTimersByTime(5000)
    expect(save).not.toHaveBeenCalled()

    second.changed(changed1)
    vi.advanceTimersByTime(500)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('an unmount with a pending change writes it once (not lost) and the remount does not write it again', () => {
    const { save, start } = setup(loaded)
    const first = start()
    first.changed(changed1)
    first.stop()
    expect(save).toHaveBeenCalledTimes(1)
    expect(save).toHaveBeenLastCalledWith(changed1)
    const second = start(changed1)
    second.changed(changed1)
    vi.advanceTimersByTime(5000)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('pagehide flushes a pending change exactly once', () => {
    const { save, start, windowTarget } = setup(loaded)
    const lifecycle = start()
    lifecycle.changed(changed1)
    windowTarget.dispatchEvent(new Event('pagehide'))
    expect(save).toHaveBeenCalledTimes(1)
    windowTarget.dispatchEvent(new Event('pagehide'))
    vi.advanceTimersByTime(5000)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('flushes when the page becomes hidden, not when it becomes visible', () => {
    const { save, start, documentTarget, setHidden } = setup(loaded)
    const lifecycle = start()
    lifecycle.changed(changed1)
    setHidden(false)
    documentTarget.dispatchEvent(new Event('visibilitychange'))
    expect(save).not.toHaveBeenCalled()
    setHidden(true)
    documentTarget.dispatchEvent(new Event('visibilitychange'))
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('stop removes the listeners', () => {
    const { save, start, windowTarget } = setup(loaded)
    const lifecycle = start()
    lifecycle.stop()
    const other = start()
    other.stop()
    lifecycle.changed(changed1) // a stopped lifecycle ignores changes
    windowTarget.dispatchEvent(new Event('pagehide'))
    vi.advanceTimersByTime(5000)
    expect(save).not.toHaveBeenCalled()
  })

  it('skipNext drops a pending write and adopts the next state without writing it (another tab\'s save)', () => {
    const { save, start } = setup(loaded)
    const lifecycle = start()
    lifecycle.changed(changed1)
    lifecycle.skipNext()
    lifecycle.changed(changed2) // the adopted state
    lifecycle.changed(changed2) // StrictMode re-runs the effect with the same state
    vi.advanceTimersByTime(5000)
    expect(save).not.toHaveBeenCalled()

    lifecycle.changed(changed1)
    vi.advanceTimersByTime(500)
    expect(save).toHaveBeenCalledTimes(1)
  })
})
