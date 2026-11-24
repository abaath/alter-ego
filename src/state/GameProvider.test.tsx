// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { INITIAL_GAME_STATE } from '../data/initialGameState'
import { serializeGame } from '../game/saveFormat'
import { useGame } from '../hooks/useGame'
import type { GameState } from '../types/game'
import { AVATAR_KEY, AVATAR_RESET_NOTICE, GAME_KEY, RECOVERED_NOTICE } from '../utils/storage'
import { GameProvider } from './GameProvider'
import { NotificationProvider } from './NotificationProvider'

const IMAGE = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA='

/** The real setItem, captured before any spy is installed, so tests can pass allowed writes through. */
const realSetItem = Storage.prototype.setItem

/** Shows a little of the state and offers buttons that dispatch actions. */
function Probe() {
  const { state, dispatch } = useGame()
  return (
    <div>
      <p data-testid="xp">{state.character.totalXp}</p>
      <p data-testid="name">{state.character.name}</p>
      <p data-testid="avatar">{state.character.avatar?.kind ?? 'none'}</p>
      <button type="button" onClick={() => dispatch({ type: 'RENAME_CHARACTER', name: 'Changed' })}>
        rename
      </button>
      <button type="button" onClick={() => dispatch({ type: 'RENAME_CHARACTER', name: 'Changed again' })}>
        rename again
      </button>
      <button type="button" onClick={() => dispatch({ type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: IMAGE } })}>
        upload
      </button>
    </div>
  )
}

function renderApp({ strict = false } = {}) {
  const tree = (
    <NotificationProvider>
      <GameProvider>
        <Probe />
      </GameProvider>
    </NotificationProvider>
  )
  return render(strict ? <StrictMode>{tree}</StrictMode> : tree)
}

function played(xp: number): GameState {
  return { ...INITIAL_GAME_STATE, character: { ...INITIAL_GAME_STATE.character, totalXp: xp } }
}

/** Keys passed to localStorage.setItem, in order. */
function writes(spy: { mock: { calls: unknown[][] } }): unknown[] {
  return spy.mock.calls.map((call) => call[0])
}

let setItem: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  localStorage.clear()
  // Only timeouts are faked, so React and Motion keep their real animation frames.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  setItem = vi.spyOn(Storage.prototype, 'setItem')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('GameProvider: loading', () => {
  it('shows the saved progress on the very first render', () => {
    localStorage.setItem(GAME_KEY, serializeGame(played(1234), 3))
    setItem.mockClear()
    renderApp()
    expect(screen.getByTestId('xp').textContent).toBe('1234')
  })

  it('a corrupt save renders the starting state and shows the repair notice once', () => {
    localStorage.setItem(GAME_KEY, '{broken')
    renderApp({ strict: true })
    expect(screen.getByTestId('xp').textContent).toBe('0')
    expect(screen.getAllByText(RECOVERED_NOTICE)).toHaveLength(1)
  })
})

describe('GameProvider: saving (real React StrictMode)', () => {
  it("StrictMode's mount, unmount, remount writes nothing after loading", () => {
    localStorage.setItem(GAME_KEY, serializeGame(played(100), 2))
    setItem.mockClear()
    renderApp({ strict: true })
    act(() => vi.advanceTimersByTime(5000))
    expect(setItem).not.toHaveBeenCalled()
  })

  it('a state change right after mount plus 500 ms produces exactly one write', () => {
    renderApp({ strict: true })
    act(() => screen.getByText('rename').click())
    act(() => vi.advanceTimersByTime(499))
    expect(writes(setItem)).toEqual([])
    act(() => vi.advanceTimersByTime(1))
    expect(writes(setItem)).toEqual([GAME_KEY])
    act(() => vi.advanceTimersByTime(5000))
    expect(writes(setItem)).toEqual([GAME_KEY])
    expect(JSON.parse(localStorage.getItem(GAME_KEY)!).state.character.name).toBe('Changed')
  })

  it('collapses quick changes into one write of the latest state', () => {
    renderApp()
    act(() => screen.getByText('rename').click())
    act(() => vi.advanceTimersByTime(200))
    act(() => screen.getByText('rename again').click())
    act(() => vi.advanceTimersByTime(500))
    expect(writes(setItem)).toEqual([GAME_KEY])
    expect(JSON.parse(localStorage.getItem(GAME_KEY)!).state.character.name).toBe('Changed again')
  })

  it('pagehide flushes the pending change exactly once', () => {
    renderApp({ strict: true })
    act(() => screen.getByText('rename').click())
    act(() => {
      window.dispatchEvent(new Event('pagehide'))
    })
    expect(writes(setItem)).toEqual([GAME_KEY])
    act(() => vi.advanceTimersByTime(5000))
    expect(writes(setItem)).toEqual([GAME_KEY])
  })

  it('writes a pending change when unmounted instead of losing it', () => {
    const { unmount } = renderApp()
    act(() => screen.getByText('rename').click())
    unmount()
    expect(writes(setItem)).toEqual([GAME_KEY])
  })
})

describe('GameProvider: avatar', () => {
  it('saves the avatar straight away under its own key', () => {
    renderApp()
    act(() => screen.getByText('upload').click())
    expect(writes(setItem)).toContain(AVATAR_KEY)
    expect(JSON.parse(localStorage.getItem(AVATAR_KEY)!).avatar).toEqual({ kind: 'upload', dataUrl: IMAGE })
  })

  it('when the avatar does not fit, resets it to an emblem and says so, while the game still saves', () => {
    setItem.mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === AVATAR_KEY && value.includes(IMAGE)) throw new DOMException('full', 'QuotaExceededError')
      realSetItem.call(this, key, value)
    })
    renderApp()
    act(() => screen.getByText('upload').click())
    expect(screen.getByText(AVATAR_RESET_NOTICE)).toBeTruthy()
    expect(screen.getByTestId('avatar').textContent).toBe('emblem')
    expect(JSON.parse(localStorage.getItem(AVATAR_KEY)!).avatar).toEqual({ kind: 'emblem', id: 'seeker' })

    act(() => screen.getByText('rename').click())
    act(() => vi.advanceTimersByTime(500))
    expect(JSON.parse(localStorage.getItem(GAME_KEY)!).state.character.name).toBe('Changed')
  })
})

describe('GameProvider: another tab', () => {
  function storageEvent(key: string, newValue: string | null) {
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key, newValue }))
    })
  }

  it('adopts a newer save from another tab, shows a notice, and does not write it back', () => {
    localStorage.setItem(GAME_KEY, serializeGame(played(100), 2))
    setItem.mockClear()
    renderApp({ strict: true })
    storageEvent(GAME_KEY, serializeGame(played(900), 7))
    expect(screen.getByTestId('xp').textContent).toBe('900')
    expect(screen.getByText('Updated with progress from another tab.')).toBeTruthy()
    act(() => vi.advanceTimersByTime(5000))
    expect(setItem).not.toHaveBeenCalled()
  })

  it('ignores storage events for other keys', () => {
    renderApp()
    storageEvent('some-other-app', serializeGame(played(900), 7))
    storageEvent(AVATAR_KEY, serializeGame(played(900), 7))
    expect(screen.getByTestId('xp').textContent).toBe('0')
  })

  it('cancels a pending local save when another tab wins, then saves the next change from there', () => {
    renderApp()
    act(() => screen.getByText('rename').click())
    storageEvent(GAME_KEY, serializeGame(played(900), 7))
    act(() => vi.advanceTimersByTime(5000))
    expect(writes(setItem)).toEqual([])

    act(() => screen.getByText('rename again').click())
    act(() => vi.advanceTimersByTime(500))
    const saved = JSON.parse(localStorage.getItem(GAME_KEY)!)
    expect(saved.revision).toBe(8)
    expect(saved.state.character.totalXp).toBe(900)
  })
})
