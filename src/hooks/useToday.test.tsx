// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useToday } from './useToday'

let visibility: DocumentVisibilityState = 'visible'

function setVisibility(state: DocumentVisibilityState) {
  visibility = state
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
  vi.setSystemTime(new Date(2026, 10, 24, 23, 59, 30))
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useToday', () => {
  it("returns today's local date key", () => {
    const { result } = renderHook(() => useToday())
    expect(result.current).toBe('2026-11-24')
  })

  it('rolls over within a minute while the tab stays open', () => {
    const { result } = renderHook(() => useToday())
    act(() => vi.advanceTimersByTime(60_000))
    expect(result.current).toBe('2026-11-25')
  })

  it('updates straight away when the tab becomes visible on a new day (e.g. a laptop waking up)', () => {
    const { result } = renderHook(() => useToday())
    setVisibility('hidden')
    vi.setSystemTime(new Date(2026, 10, 25, 8, 0, 0))
    expect(result.current).toBe('2026-11-24')
    setVisibility('visible')
    expect(result.current).toBe('2026-11-25')
  })

  it('does not recheck when the tab is hidden', () => {
    const { result } = renderHook(() => useToday())
    vi.setSystemTime(new Date(2026, 10, 25, 8, 0, 0))
    setVisibility('hidden')
    expect(result.current).toBe('2026-11-24')
  })
})
