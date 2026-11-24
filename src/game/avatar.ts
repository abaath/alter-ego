/**
 * Pure avatar rules: file checks, resize maths and safe parsing. No DOM, no storage.
 * The browser glue that reads files and draws to a canvas lives in src/utils/imageUpload.ts.
 */

import type { AvatarChoice, EmblemId, SavedUpload } from '../types/character'

export type ImageType = 'png' | 'jpeg' | 'webp'

const MIME_FOR: Record<ImageType, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

/** Largest file accepted before resizing. */
export const MAX_AVATAR_FILE_BYTES = 5 * 1024 * 1024

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff]

function startsWith(head: Uint8Array, signature: readonly number[], offset = 0): boolean {
  return head.length >= offset + signature.length && signature.every((byte, i) => head[offset + i] === byte)
}

function ascii(text: string): number[] {
  return Array.from(text, (ch) => ch.charCodeAt(0))
}

/**
 * The real format from the file's first bytes ("magic bytes"), or null if it is not PNG, JPEG or
 * WebP. The browser's MIME type comes from the file name, so it cannot be trusted on its own.
 */
export function detectImageType(head: Uint8Array): ImageType | null {
  if (startsWith(head, PNG_SIGNATURE)) return 'png'
  if (startsWith(head, JPEG_SIGNATURE)) return 'jpeg'
  if (startsWith(head, ascii('RIFF')) && startsWith(head, ascii('WEBP'), 8)) return 'webp'
  return null
}

export type AvatarFileCheck = { ok: true; type: ImageType } | { ok: false; reason: string }

/**
 * Checks a chosen file before it is decoded: allowed type (PNG, JPEG or WebP; never SVG), not empty,
 * 5 MB limit, and magic bytes that agree with the MIME type.
 */
export function validateAvatarFile(file: { mimeType: string; size: number; head: Uint8Array }): AvatarFileCheck {
  const mime = file.mimeType.toLowerCase()
  const declared = (Object.keys(MIME_FOR) as ImageType[]).find((type) => MIME_FOR[type] === mime)
  if (!declared) return { ok: false, reason: 'Use a PNG, JPEG or WebP image' }
  if (file.size === 0) return { ok: false, reason: 'That file is empty' }
  if (file.size > MAX_AVATAR_FILE_BYTES) return { ok: false, reason: 'Image must be 5 MB or smaller' }
  if (detectImageType(file.head) !== declared) return { ok: false, reason: "File contents don't match its type" }
  return { ok: true, type: declared }
}

/** Saved avatar images are square, this many pixels per side. */
export const AVATAR_SIZE = 256
export const MIN_AVATAR_SIDE = 64
/** Decoding limits that protect memory on phones. */
export const MAX_AVATAR_SIDE = 8192
export const MAX_AVATAR_PIXELS = 40_000_000

export type DimensionCheck = { ok: true } | { ok: false; reason: string }

/** Checks decoded image dimensions: readable, at least 64 x 64, at most 8192 px per side and 40 megapixels. */
export function validateDimensions(width: number, height: number): DimensionCheck {
  if (![width, height].every((side) => Number.isFinite(side) && side > 0)) {
    return { ok: false, reason: "Couldn't read that image's size" }
  }
  if (Math.min(width, height) < MIN_AVATAR_SIDE) {
    return { ok: false, reason: 'Image must be at least 64 x 64 pixels' }
  }
  if (Math.max(width, height) > MAX_AVATAR_SIDE || width * height > MAX_AVATAR_PIXELS) {
    return { ok: false, reason: 'Image is too large (max 8192 px per side, 40 megapixels)' }
  }
  return { ok: true }
}

/**
 * The centred square to cut from a width x height image so it fills the octagon with no bars:
 * draw source (sx, sy, size, size) into a target x target canvas.
 */
export function coverCrop(
  width: number,
  height: number,
  target: number = AVATAR_SIZE,
): { sx: number; sy: number; size: number; target: number } {
  const size = Math.min(width, height)
  return { sx: Math.floor((width - size) / 2), sy: Math.floor((height - size) / 2), size, target }
}

/** The built-in emblems, in picker order. Art and names live in src/data/emblems.ts. */
export const EMBLEM_IDS: readonly EmblemId[] = ['seeker', 'vanguard', 'sage', 'warden', 'striker', 'oracle']

export const DEFAULT_AVATAR: AvatarChoice = { kind: 'emblem', id: 'seeker' }

/** Longest saved image string (about 150 KB), well inside the browser's LocalStorage limit. */
export const MAX_AVATAR_DATA_URL_LENGTH = 200_000
export const MAX_AVATAR_DESCRIPTION_LENGTH = 80

const DATA_URL_PATTERN = /^data:image\/(?:webp|jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/

/** True for a base64 PNG, JPEG or WebP data URL within the size limit. Never SVG, never a remote URL. */
export function isAvatarDataUrl(value: string): boolean {
  if (value.length > MAX_AVATAR_DATA_URL_LENGTH) return false
  const match = DATA_URL_PATTERN.exec(value)
  return match !== null && match[1].length % 4 === 0
}

/** Trimmed, whitespace collapsed, at most 80 characters (never splits an emoji); '' if nothing is left. */
export function normalizeAvatarDescription(input: string): string {
  const collapsed = input.trim().replace(/\s+/g, ' ')
  return Array.from(collapsed).slice(0, MAX_AVATAR_DESCRIPTION_LENGTH).join('').trim()
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Rebuilds a safe avatar from untrusted data (a saved value or an action payload), keeping only
 * known fields. Returns null for anything missing, malformed, unknown or over the size limit.
 */
export function parseAvatar(value: unknown): AvatarChoice | null {
  if (!isRecord(value)) return null
  if (value.kind === 'emblem') {
    const id = EMBLEM_IDS.find((emblem) => emblem === value.id)
    return id ? { kind: 'emblem', id } : null
  }
  if (value.kind === 'upload' && typeof value.dataUrl === 'string' && isAvatarDataUrl(value.dataUrl)) {
    const description = typeof value.description === 'string' ? normalizeAvatarDescription(value.description) : ''
    return description
      ? { kind: 'upload', dataUrl: value.dataUrl, description }
      : { kind: 'upload', dataUrl: value.dataUrl }
  }
  return null
}

/** The avatar to show: the saved choice if valid, otherwise the default emblem. */
export function resolveAvatar(character: { avatar?: unknown }): AvatarChoice {
  return parseAvatar(character.avatar) ?? DEFAULT_AVATAR
}

/** Rebuilds a saved image with the same checks as an upload; null if missing or invalid. */
export function parseSavedUpload(value: unknown): SavedUpload | null {
  if (!isRecord(value)) return null
  const parsed = parseAvatar({ kind: 'upload', dataUrl: value.dataUrl, description: value.description })
  if (parsed === null || parsed.kind !== 'upload') return null
  return parsed.description ? { dataUrl: parsed.dataUrl, description: parsed.description } : { dataUrl: parsed.dataUrl }
}

/** The saved image to offer as the "Your image" tile, or null if there is none (or it is corrupted). */
export function resolveSavedUpload(character: { savedUpload?: unknown }): SavedUpload | null {
  return parseSavedUpload(character.savedUpload)
}
