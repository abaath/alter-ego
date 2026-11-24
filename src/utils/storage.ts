/**
 * The only module that touches LocalStorage.
 *
 * Two independent keys, so a full or damaged store only ever loses the avatar, never the game:
 *   alter-ego:save   - main game save (versioned, with a revision counter for two-tab sync)
 *   alter-ego:avatar - avatar and kept image (versioned)
 *
 * All parsing and validation is pure (src/game/saveFormat.ts, avatarSaveFormat.ts). The storage
 * object is passed in, so this file is tested in Node with a fake store.
 */
import { DEFAULT_AVATAR } from '../game/avatar'
import { parseAvatarSave, serializeAvatar } from '../game/avatarSaveFormat'
import type { AvatarLoadResult } from '../game/avatarSaveFormat'
import { parseGameSave, serializeGame } from '../game/saveFormat'
import type { GameLoadResult } from '../game/saveFormat'
import type { AvatarChoice, SavedUpload } from '../types/character'
import type { GameState } from '../types/game'

export const GAME_KEY = 'alter-ego:save'
export const AVATAR_KEY = 'alter-ego:avatar'

export const STORAGE_UNAVAILABLE_NOTICE = "Progress can't be saved in this browser mode."
export const SAVE_FAILED_NOTICE = "Progress couldn't be saved because storage is full. It will try again on your next change."
export const AVATAR_RESET_NOTICE = 'Your avatar was reset to an emblem because storage is full.'
export const RECOVERED_NOTICE = 'Some saved progress could not be read and was repaired.'
export const NEWER_SAVE_NOTICE =
  "This save is from a newer version of ALTER EGO. It was left untouched, and progress here won't be saved."

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

/** ok: written. full: storage limit. unavailable: blocked or private mode. skipped: never overwrite a newer save. */
export type WriteResult = 'ok' | 'full' | 'unavailable' | 'skipped'

export interface SaveOutcome {
  result: WriteResult
  /** A message to show the player, or null (each kind of problem is announced once, not on every retry). */
  notice: string | null
}

export interface AvatarSaveOutcome extends SaveOutcome {
  /** The image did not fit: storage now holds the default emblem and the app should switch to it. */
  resetAvatar: boolean
}

export function isQuotaError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  )
}

/** window.localStorage, or null where it is missing or blocked (accessing it can throw). */
function browserStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export interface SaveSession {
  loadGame: () => GameLoadResult & { notice: string | null }
  loadAvatar: () => AvatarLoadResult
  saveGame: (state: GameState) => SaveOutcome
  saveAvatar: (avatar: AvatarChoice, savedUpload: SavedUpload | null) => AvatarSaveOutcome
  /** For a `storage` event: the newer save from another tab to adopt, or null to ignore it. */
  readExternalChange: (key: string | null, newValue: string | null) => GameLoadResult | null
  /** Revision of the last main save this tab wrote or adopted. */
  readonly revision: number
}

export function createSaveSession(storage: StorageLike | null = browserStorage()): SaveSession {
  let store = storage
  let revision = 0
  let gameWritable = true
  let avatarWritable = true
  let gameFailing = false
  let unavailableShown = false
  let lastAvatarJson: string | null = null

  function read(key: string): string | null {
    if (!store) return null
    try {
      return store.getItem(key)
    } catch {
      store = null // blocked: carry on in memory
      return null
    }
  }

  function unavailable(): SaveOutcome {
    const notice = unavailableShown ? null : STORAGE_UNAVAILABLE_NOTICE
    unavailableShown = true
    return { result: 'unavailable', notice }
  }

  function write(key: string, value: string): 'ok' | 'full' | 'unavailable' {
    if (!store) return 'unavailable'
    try {
      store.setItem(key, value)
      return 'ok'
    } catch (error) {
      return isQuotaError(error) ? 'full' : 'unavailable'
    }
  }

  return {
    loadGame() {
      const result = parseGameSave(read(GAME_KEY))
      revision = result.revision
      gameWritable = result.writable
      const notice = result.status === 'newer' ? NEWER_SAVE_NOTICE : result.status === 'recovered' ? RECOVERED_NOTICE : null
      return { ...result, notice }
    },

    loadAvatar() {
      const result = parseAvatarSave(read(AVATAR_KEY))
      avatarWritable = result.writable
      lastAvatarJson = result.status === 'loaded' ? serializeAvatar(result.avatar, result.savedUpload) : null
      return result
    },

    saveGame(state) {
      if (!gameWritable) return { result: 'skipped', notice: null }
      const result = write(GAME_KEY, serializeGame(state, revision + 1))
      if (result === 'ok') {
        revision += 1
        gameFailing = false
        return { result, notice: null }
      }
      if (result === 'unavailable') return unavailable()
      const notice = gameFailing ? null : SAVE_FAILED_NOTICE
      gameFailing = true
      return { result, notice }
    },

    saveAvatar(avatar, savedUpload) {
      if (!avatarWritable) return { result: 'skipped', notice: null, resetAvatar: false }
      const json = serializeAvatar(avatar, savedUpload)
      if (json === lastAvatarJson) return { result: 'ok', notice: null, resetAvatar: false }
      const result = write(AVATAR_KEY, json)
      if (result === 'ok') {
        lastAvatarJson = json
        return { result, notice: null, resetAvatar: false }
      }
      if (result === 'unavailable') return { ...unavailable(), resetAvatar: false }
      // Full: keep the game safe by falling back to the small default-emblem avatar.
      const fallback = serializeAvatar(DEFAULT_AVATAR, null)
      lastAvatarJson = write(AVATAR_KEY, fallback) === 'ok' ? fallback : null
      return { result: 'full', notice: AVATAR_RESET_NOTICE, resetAvatar: true }
    },

    readExternalChange(key, newValue) {
      if (key !== GAME_KEY || newValue === null) return null
      const result = parseGameSave(newValue)
      if (result.status === 'newer') {
        gameWritable = false
        return null
      }
      if (result.revision <= revision) return null // our own write, or an older one
      revision = result.revision
      return result
    },

    get revision() {
      return revision
    },
  }
}
