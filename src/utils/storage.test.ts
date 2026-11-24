import { describe, expect, it } from 'vitest'
import { INITIAL_GAME_STATE } from '../data/initialGameState'
import { DEFAULT_AVATAR } from '../game/avatar'
import { serializeAvatar } from '../game/avatarSaveFormat'
import { serializeGame } from '../game/saveFormat'
import type { GameState } from '../types/game'
import {
  AVATAR_KEY,
  AVATAR_RESET_NOTICE,
  GAME_KEY,
  NEWER_SAVE_NOTICE,
  RECOVERED_NOTICE,
  SAVE_FAILED_NOTICE,
  STORAGE_UNAVAILABLE_NOTICE,
  createSaveSession,
  isQuotaError,
} from './storage'
import type { StorageLike } from './storage'

const IMAGE = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA='

/** In-memory stand-in for localStorage that records writes and can fail per key. */
class FakeStorage implements StorageLike {
  data = new Map<string, string>()
  writes: string[] = []
  fail = new Map<string, 'quota' | 'security'>()
  failReads = false

  getItem(key: string): string | null {
    if (this.failReads) throw new DOMException('blocked', 'SecurityError')
    return this.data.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    const failure = this.fail.get(key)
    if (failure === 'quota') throw new DOMException('full', 'QuotaExceededError')
    if (failure === 'security') throw new DOMException('blocked', 'SecurityError')
    this.writes.push(key)
    this.data.set(key, value)
  }
}

function played(xp: number): GameState {
  return { ...INITIAL_GAME_STATE, character: { ...INITIAL_GAME_STATE.character, totalXp: xp } }
}

function savedRevision(storage: FakeStorage): number {
  return JSON.parse(storage.data.get(GAME_KEY)!).revision
}

describe('isQuotaError', () => {
  it.each([
    ['the standard name', new DOMException('x', 'QuotaExceededError')],
    ["Firefox's name", new DOMException('x', 'NS_ERROR_DOM_QUOTA_REACHED')],
  ])('recognises %s', (_label, error) => {
    expect(isQuotaError(error)).toBe(true)
  })

  it.each([
    ['a security error', new DOMException('x', 'SecurityError')],
    ['a plain Error', new Error('QuotaExceededError')],
    ['a string', 'QuotaExceededError'],
  ])('does not treat %s as a full store', (_label, error) => {
    expect(isQuotaError(error)).toBe(false)
  })
})

describe('loading', () => {
  it('starts fresh when nothing is stored', () => {
    const session = createSaveSession(new FakeStorage())
    expect(session.loadGame().status).toBe('fresh')
    expect(session.loadAvatar().avatar).toEqual(DEFAULT_AVATAR)
  })

  it('loads the main save and the avatar from their own keys', () => {
    const storage = new FakeStorage()
    storage.data.set(GAME_KEY, serializeGame(played(700), 5))
    storage.data.set(AVATAR_KEY, serializeAvatar({ kind: 'emblem', id: 'sage' }, { dataUrl: IMAGE }))
    const session = createSaveSession(storage)
    expect(session.loadGame()).toMatchObject({ status: 'loaded', state: played(700), revision: 5 })
    expect(session.loadAvatar()).toMatchObject({ avatar: { kind: 'emblem', id: 'sage' }, savedUpload: { dataUrl: IMAGE } })
  })

  it('continues the revision count after loading', () => {
    const storage = new FakeStorage()
    storage.data.set(GAME_KEY, serializeGame(played(700), 5))
    const session = createSaveSession(storage)
    session.loadGame()
    session.saveGame(played(750))
    expect(savedRevision(storage)).toBe(6)
  })

  it('a corrupt main save does not affect the avatar, and a corrupt avatar does not affect the game', () => {
    const storage = new FakeStorage()
    storage.data.set(GAME_KEY, '{broken')
    storage.data.set(AVATAR_KEY, serializeAvatar({ kind: 'emblem', id: 'oracle' }, null))
    const first = createSaveSession(storage)
    expect(first.loadGame().status).toBe('recovered')
    expect(first.loadAvatar().avatar).toEqual({ kind: 'emblem', id: 'oracle' })

    storage.data.set(GAME_KEY, serializeGame(played(900), 2))
    storage.data.set(AVATAR_KEY, '{broken')
    const second = createSaveSession(storage)
    expect(second.loadGame().state).toEqual(played(900))
    expect(second.loadAvatar()).toMatchObject({ avatar: DEFAULT_AVATAR, status: 'recovered' })
  })
})

describe('notices on load', () => {
  it('has no notice for a fresh start or a clean load', () => {
    expect(createSaveSession(new FakeStorage()).loadGame().notice).toBeNull()
    const storage = new FakeStorage()
    storage.data.set(GAME_KEY, serializeGame(played(10), 1))
    expect(createSaveSession(storage).loadGame().notice).toBeNull()
  })

  it('says progress was repaired when the save had to be recovered', () => {
    const storage = new FakeStorage()
    storage.data.set(GAME_KEY, '{broken')
    expect(createSaveSession(storage).loadGame().notice).toBe(RECOVERED_NOTICE)
  })

  it('explains that a newer save was left untouched', () => {
    const storage = new FakeStorage()
    storage.data.set(GAME_KEY, JSON.stringify({ version: 99, revision: 1, state: {} }))
    expect(createSaveSession(storage).loadGame().notice).toBe(NEWER_SAVE_NOTICE)
  })
})

describe('storage that is unavailable (private mode, blocked)', () => {
  it('works in memory and shows the "can\'t be saved" notice only once across both keys', () => {
    const session = createSaveSession(null)
    expect(session.loadGame().status).toBe('fresh')
    expect(session.saveGame(played(50))).toEqual({ result: 'unavailable', notice: STORAGE_UNAVAILABLE_NOTICE })
    expect(session.saveGame(played(75))).toEqual({ result: 'unavailable', notice: null })
    expect(session.saveAvatar({ kind: 'emblem', id: 'sage' }, null)).toEqual({
      result: 'unavailable',
      notice: null,
      resetAvatar: false,
    })
  })

  it('treats a store that throws on read as unavailable', () => {
    const storage = new FakeStorage()
    storage.failReads = true
    const session = createSaveSession(storage)
    expect(session.loadGame().status).toBe('fresh')
    expect(session.saveGame(played(50)).result).toBe('unavailable')
    expect(storage.writes).toEqual([])
  })
})

describe('a save from a newer version is never overwritten', () => {
  it('skips every main-save write and leaves the stored text untouched', () => {
    const storage = new FakeStorage()
    const newer = JSON.stringify({ version: 99, revision: 40, state: { future: true } })
    storage.data.set(GAME_KEY, newer)
    const session = createSaveSession(storage)
    expect(session.loadGame().status).toBe('newer')
    expect(session.saveGame(played(100))).toEqual({ result: 'skipped', notice: null })
    expect(session.saveGame(played(200)).result).toBe('skipped')
    expect(storage.writes).not.toContain(GAME_KEY)
    expect(storage.data.get(GAME_KEY)).toBe(newer)
  })

  it('skips every avatar write when the avatar save is newer', () => {
    const storage = new FakeStorage()
    const newer = JSON.stringify({ version: 2, avatar: { kind: 'slot', slot: 0 }, uploadSlots: [] })
    storage.data.set(AVATAR_KEY, newer)
    const session = createSaveSession(storage)
    session.loadAvatar()
    expect(session.saveAvatar({ kind: 'emblem', id: 'sage' }, null).result).toBe('skipped')
    expect(storage.writes).not.toContain(AVATAR_KEY)
    expect(storage.data.get(AVATAR_KEY)).toBe(newer)
  })
})

describe('the main save and the avatar fail independently', () => {
  it('a full main save does not stop the avatar from saving', () => {
    const storage = new FakeStorage()
    storage.fail.set(GAME_KEY, 'quota')
    const session = createSaveSession(storage)
    session.loadGame()
    session.loadAvatar()
    expect(session.saveGame(played(100))).toEqual({ result: 'full', notice: SAVE_FAILED_NOTICE })
    expect(session.saveAvatar({ kind: 'emblem', id: 'sage' }, null)).toEqual({ result: 'ok', notice: null, resetAvatar: false })
    expect(storage.writes).toEqual([AVATAR_KEY])
  })

  it('a full avatar store resets the avatar to an emblem but the main save still works', () => {
    const storage = new FakeStorage()
    const session = createSaveSession(storage)
    session.loadGame()
    session.loadAvatar()
    // Only the first avatar write (with the image) fails; the small emblem fallback fits.
    let calls = 0
    const original = storage.setItem.bind(storage)
    storage.setItem = (key, value) => {
      if (key === AVATAR_KEY && calls++ === 0) throw new DOMException('full', 'QuotaExceededError')
      original(key, value)
    }
    expect(session.saveAvatar({ kind: 'upload', dataUrl: IMAGE }, { dataUrl: IMAGE })).toEqual({
      result: 'full',
      notice: AVATAR_RESET_NOTICE,
      resetAvatar: true,
    })
    expect(JSON.parse(storage.data.get(AVATAR_KEY)!)).toEqual({ version: 1, avatar: DEFAULT_AVATAR })
    expect(session.saveGame(played(100)).result).toBe('ok')
  })

  it('still resets the avatar in memory when even the emblem fallback cannot be written', () => {
    const storage = new FakeStorage()
    storage.fail.set(AVATAR_KEY, 'quota')
    const session = createSaveSession(storage)
    session.loadAvatar()
    expect(session.saveAvatar({ kind: 'upload', dataUrl: IMAGE }, { dataUrl: IMAGE })).toEqual({
      result: 'full',
      notice: AVATAR_RESET_NOTICE,
      resetAvatar: true,
    })
  })

  it('says the avatar was reset to an emblem', () => {
    expect(AVATAR_RESET_NOTICE).toBe('Your avatar was reset to an emblem because storage is full.')
  })
})

describe('after a failed main write', () => {
  it('shows the notice once per run of failures, does not advance the revision, and saves on the next successful try', () => {
    const storage = new FakeStorage()
    storage.data.set(GAME_KEY, serializeGame(played(100), 3))
    const session = createSaveSession(storage)
    session.loadGame()

    storage.fail.set(GAME_KEY, 'quota')
    expect(session.saveGame(played(150))).toEqual({ result: 'full', notice: SAVE_FAILED_NOTICE })
    expect(session.saveGame(played(200))).toEqual({ result: 'full', notice: null })
    expect(session.revision).toBe(3)

    storage.fail.delete(GAME_KEY)
    expect(session.saveGame(played(250))).toEqual({ result: 'ok', notice: null })
    expect(savedRevision(storage)).toBe(4)

    storage.fail.set(GAME_KEY, 'quota')
    expect(session.saveGame(played(300)).notice).toBe(SAVE_FAILED_NOTICE)
  })
})

describe('avatar writes', () => {
  it('does not rewrite the avatar when it has not changed since the last write', () => {
    const storage = new FakeStorage()
    const session = createSaveSession(storage)
    session.loadAvatar()
    session.saveAvatar({ kind: 'upload', dataUrl: IMAGE }, { dataUrl: IMAGE })
    session.saveAvatar({ kind: 'upload', dataUrl: IMAGE }, { dataUrl: IMAGE })
    expect(storage.writes).toEqual([AVATAR_KEY])
  })

  it('does not rewrite what was just loaded', () => {
    const storage = new FakeStorage()
    storage.data.set(AVATAR_KEY, serializeAvatar({ kind: 'emblem', id: 'sage' }, null))
    const session = createSaveSession(storage)
    session.loadAvatar()
    expect(session.saveAvatar({ kind: 'emblem', id: 'sage' }, null).result).toBe('ok')
    expect(storage.writes).toEqual([])
  })
})

describe('changes made in another tab', () => {
  function setup() {
    const storage = new FakeStorage()
    storage.data.set(GAME_KEY, serializeGame(played(100), 4))
    const session = createSaveSession(storage)
    session.loadGame()
    return session
  }

  it('ignores storage events for other keys', () => {
    expect(setup().readExternalChange(AVATAR_KEY, serializeGame(played(999), 99))).toBeNull()
    expect(setup().readExternalChange('something-else', serializeGame(played(999), 99))).toBeNull()
  })

  it("ignores this tab's own writes (same revision) and older saves", () => {
    const session = setup()
    session.saveGame(played(150)) // revision 5
    expect(session.readExternalChange(GAME_KEY, serializeGame(played(150), 5))).toBeNull()
    expect(session.readExternalChange(GAME_KEY, serializeGame(played(50), 3))).toBeNull()
  })

  it('ignores the key being cleared in another tab (never wipes this tab)', () => {
    expect(setup().readExternalChange(GAME_KEY, null)).toBeNull()
  })

  it('adopts a higher revision from another tab and continues counting from it', () => {
    const session = setup()
    const change = session.readExternalChange(GAME_KEY, serializeGame(played(800), 9))
    expect(change?.state).toEqual(played(800))
    expect(session.revision).toBe(9)
  })

  it('stops writing if another tab wrote a save from a newer version', () => {
    const storage = new FakeStorage()
    const session = createSaveSession(storage)
    session.loadGame()
    const newer = JSON.stringify({ version: 99, revision: 1, state: {} })
    storage.data.set(GAME_KEY, newer)
    expect(session.readExternalChange(GAME_KEY, newer)).toBeNull()
    expect(session.saveGame(played(10)).result).toBe('skipped')
    expect(storage.data.get(GAME_KEY)).toBe(newer)
  })
})
