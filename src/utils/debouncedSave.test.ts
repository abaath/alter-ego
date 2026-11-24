import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SAVE_DEBOUNCE_MS, createDebouncedSaver } from './debouncedSave'

describe('createDebouncedSaver', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('waits 500 ms after the last change', () => {
    expect(SAVE_DEBOUNCE_MS).toBe(500)
    const save = vi.fn()
    const saver = createDebouncedSaver(save)
    saver.schedule()
    vi.advanceTimersByTime(300)
    saver.schedule()
    vi.advanceTimersByTime(499)
    expect(save).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('collapses many quick changes into one save', () => {
    const save = vi.fn()
    const saver = createDebouncedSaver(save)
    for (let i = 0; i < 10; i += 1) saver.schedule()
    vi.runAllTimers()
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('flush (as on pagehide) saves a pending change exactly once, immediately', () => {
    const save = vi.fn()
    const saver = createDebouncedSaver(save)
    saver.schedule()
    saver.schedule()
    saver.flush()
    expect(save).toHaveBeenCalledTimes(1)
    vi.runAllTimers()
    saver.flush()
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('flush does nothing when no change is pending', () => {
    const save = vi.fn()
    createDebouncedSaver(save).flush()
    expect(save).not.toHaveBeenCalled()
  })

  it('cancel drops a pending save', () => {
    const save = vi.fn()
    const saver = createDebouncedSaver(save)
    saver.schedule()
    saver.cancel()
    vi.runAllTimers()
    expect(save).not.toHaveBeenCalled()
  })

  it('never retries on its own after a save (a failed write waits for the next change)', () => {
    const save = vi.fn()
    const saver = createDebouncedSaver(save)
    saver.schedule()
    vi.runAllTimers()
    vi.advanceTimersByTime(60_000)
    expect(save).toHaveBeenCalledTimes(1)
  })
})
