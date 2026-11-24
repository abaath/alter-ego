/**
 * Versioned avatar save, stored under its own key (alter-ego:avatar) so a full or damaged store only
 * ever loses the avatar, never the game. Pure: src/utils/storage.ts reads and writes the string.
 */
import type { AvatarChoice, EmblemId, SavedUpload } from '../types/character'
import { DEFAULT_AVATAR, parseAvatar, parseSavedUpload } from './avatar'

export const AVATAR_SAVE_VERSION = 1

export interface AvatarLoadResult {
  avatar: AvatarChoice
  savedUpload: SavedUpload | null
  status: 'fresh' | 'loaded' | 'recovered' | 'newer'
  /** False for a save from a newer version: it must never be overwritten by this version. */
  writable: boolean
}

export function serializeAvatar(avatar: AvatarChoice, savedUpload: SavedUpload | null): string {
  return JSON.stringify(
    savedUpload ? { version: AVATAR_SAVE_VERSION, avatar, savedUpload } : { version: AVATAR_SAVE_VERSION, avatar },
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const RECOVERED: AvatarLoadResult = { avatar: DEFAULT_AVATAR, savedUpload: null, status: 'recovered', writable: true }

/** Reads the avatar save string (or null when nothing is saved). Never throws; falls back to Seeker. */
export function parseAvatarSave(raw: string | null): AvatarLoadResult {
  if (raw === null) return { avatar: DEFAULT_AVATAR, savedUpload: null, status: 'fresh', writable: true }

  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return RECOVERED
  }
  if (!isRecord(data)) return RECOVERED
  const { version } = data
  if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1) return RECOVERED
  if (version > AVATAR_SAVE_VERSION) {
    return { avatar: DEFAULT_AVATAR, savedUpload: null, status: 'newer', writable: false }
  }

  // Version 1 is current: load it as it is. Future versions add a migration step here.
  const avatar = parseAvatar(data.avatar)
  const savedUpload = data.savedUpload === undefined ? null : parseSavedUpload(data.savedUpload)
  const damaged = avatar === null || (data.savedUpload !== undefined && savedUpload === null)
  return { avatar: avatar ?? DEFAULT_AVATAR, savedUpload, status: damaged ? 'recovered' : 'loaded', writable: true }
}

/** Planned v2 shape for the parked upload-slots change. */
export interface AvatarSaveV2 {
  version: 2
  avatar: { kind: 'emblem'; id: EmblemId } | { kind: 'slot'; slot: number }
  uploadSlots: { slot: number; dataUrl: string; description?: string }[]
}

function slotEntry(slot: number, image: { dataUrl: string; description?: string }): AvatarSaveV2['uploadSlots'][number] {
  return image.description ? { slot, dataUrl: image.dataUrl, description: image.description } : { slot, dataUrl: image.dataUrl }
}

/**
 * Tested stub for the parked slots change; not called while version 1 is current.
 * The active uploaded image goes to slot 0 (stored once); a different kept image goes to the next slot.
 */
export function migrateAvatarV1ToV2(v1: { avatar: AvatarChoice; savedUpload: SavedUpload | null }): AvatarSaveV2 {
  const { avatar, savedUpload } = v1
  if (avatar.kind === 'emblem') {
    return { version: 2, avatar, uploadSlots: savedUpload ? [slotEntry(0, savedUpload)] : [] }
  }
  const uploadSlots = [slotEntry(0, savedUpload && savedUpload.dataUrl === avatar.dataUrl ? savedUpload : avatar)]
  if (savedUpload && savedUpload.dataUrl !== avatar.dataUrl) uploadSlots.push(slotEntry(1, savedUpload))
  return { version: 2, avatar: { kind: 'slot', slot: 0 }, uploadSlots }
}
