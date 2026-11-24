import { describe, expect, it } from 'vitest'
import type { AvatarChoice, SavedUpload } from '../types/character'
import { DEFAULT_AVATAR, MAX_AVATAR_DATA_URL_LENGTH } from './avatar'
import { AVATAR_SAVE_VERSION, migrateAvatarV1ToV2, parseAvatarSave, serializeAvatar } from './avatarSaveFormat'

const IMAGE_A = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA='
const IMAGE_B = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='

describe('serializeAvatar', () => {
  it('writes version 1 with the avatar and the saved image', () => {
    expect(AVATAR_SAVE_VERSION).toBe(1)
    expect(JSON.parse(serializeAvatar({ kind: 'emblem', id: 'sage' }, { dataUrl: IMAGE_A }))).toEqual({
      version: 1,
      avatar: { kind: 'emblem', id: 'sage' },
      savedUpload: { dataUrl: IMAGE_A },
    })
  })

  it('leaves savedUpload out when there is no saved image', () => {
    expect(JSON.parse(serializeAvatar({ kind: 'emblem', id: 'seeker' }, null))).toEqual({
      version: 1,
      avatar: { kind: 'emblem', id: 'seeker' },
    })
  })
})

describe('parseAvatarSave: v1 data loads unchanged', () => {
  it.each<[string, AvatarChoice, SavedUpload | null]>([
    ['an emblem with no saved image', { kind: 'emblem', id: 'oracle' }, null],
    ['an emblem with a kept image', { kind: 'emblem', id: 'warden' }, { dataUrl: IMAGE_A, description: 'me' }],
    ['an active upload and its saved copy', { kind: 'upload', dataUrl: IMAGE_A }, { dataUrl: IMAGE_A }],
  ])('round-trips %s', (_label, avatar, savedUpload) => {
    expect(parseAvatarSave(serializeAvatar(avatar, savedUpload))).toEqual({
      avatar,
      savedUpload,
      status: 'loaded',
      writable: true,
    })
  })

  it('keeps the v1 shape (no slot migration is applied while v1 is current)', () => {
    const result = parseAvatarSave(serializeAvatar({ kind: 'upload', dataUrl: IMAGE_A }, { dataUrl: IMAGE_A }))
    expect(result.avatar.kind).toBe('upload')
    expect(result).not.toHaveProperty('uploadSlots')
  })
})

describe('parseAvatarSave: missing, damaged or newer data', () => {
  it('starts with the default emblem when nothing is saved', () => {
    expect(parseAvatarSave(null)).toEqual({ avatar: DEFAULT_AVATAR, savedUpload: null, status: 'fresh', writable: true })
  })

  it.each([
    ['invalid JSON', '{"version":1,'],
    ['a JSON array', '[]'],
    ['JSON null', 'null'],
    ['a bad version', JSON.stringify({ version: 'one', avatar: { kind: 'emblem', id: 'sage' } })],
    ['an unversioned value', JSON.stringify({ avatar: { kind: 'emblem', id: 'sage' } })],
  ])('falls back to the default emblem for %s', (_label, raw) => {
    expect(parseAvatarSave(raw)).toEqual({
      avatar: DEFAULT_AVATAR,
      savedUpload: null,
      status: 'recovered',
      writable: true,
    })
  })

  it('replaces an invalid avatar with the default emblem but keeps a valid saved image', () => {
    const raw = JSON.stringify({ version: 1, avatar: { kind: 'emblem', id: 'dragon' }, savedUpload: { dataUrl: IMAGE_A } })
    expect(parseAvatarSave(raw)).toEqual({
      avatar: DEFAULT_AVATAR,
      savedUpload: { dataUrl: IMAGE_A },
      status: 'recovered',
      writable: true,
    })
  })

  it('drops an invalid saved image but keeps a valid avatar', () => {
    const raw = JSON.stringify({
      version: 1,
      avatar: { kind: 'emblem', id: 'sage' },
      savedUpload: { dataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' },
    })
    expect(parseAvatarSave(raw)).toEqual({
      avatar: { kind: 'emblem', id: 'sage' },
      savedUpload: null,
      status: 'recovered',
      writable: true,
    })
  })

  it('rejects an oversized image in the avatar itself', () => {
    const huge = 'data:image/webp;base64,' + 'A'.repeat(MAX_AVATAR_DATA_URL_LENGTH)
    expect(parseAvatarSave(JSON.stringify({ version: 1, avatar: { kind: 'upload', dataUrl: huge } })).avatar).toEqual(
      DEFAULT_AVATAR,
    )
  })

  it('treats a newer avatar save as read-only and shows the default emblem in memory', () => {
    const raw = JSON.stringify({ version: 2, avatar: { kind: 'slot', slot: 0 }, uploadSlots: [] })
    expect(parseAvatarSave(raw)).toEqual({ avatar: DEFAULT_AVATAR, savedUpload: null, status: 'newer', writable: false })
  })
})

describe('migrateAvatarV1ToV2 (tested stub for the parked upload-slots change; not used yet)', () => {
  it('keeps an emblem and moves the kept image into slot 0', () => {
    expect(migrateAvatarV1ToV2({ avatar: { kind: 'emblem', id: 'sage' }, savedUpload: { dataUrl: IMAGE_A, description: 'me' } })).toEqual({
      version: 2,
      avatar: { kind: 'emblem', id: 'sage' },
      uploadSlots: [{ slot: 0, dataUrl: IMAGE_A, description: 'me' }],
    })
  })

  it('points an active upload at slot 0 when it is the kept image (stored once)', () => {
    expect(migrateAvatarV1ToV2({ avatar: { kind: 'upload', dataUrl: IMAGE_A }, savedUpload: { dataUrl: IMAGE_A } })).toEqual({
      version: 2,
      avatar: { kind: 'slot', slot: 0 },
      uploadSlots: [{ slot: 0, dataUrl: IMAGE_A }],
    })
  })

  it('stores an active upload with no kept copy in slot 0', () => {
    expect(migrateAvatarV1ToV2({ avatar: { kind: 'upload', dataUrl: IMAGE_A, description: 'x' }, savedUpload: null })).toEqual({
      version: 2,
      avatar: { kind: 'slot', slot: 0 },
      uploadSlots: [{ slot: 0, dataUrl: IMAGE_A, description: 'x' }],
    })
  })

  it('keeps both images when the active upload and the kept image differ', () => {
    expect(migrateAvatarV1ToV2({ avatar: { kind: 'upload', dataUrl: IMAGE_A }, savedUpload: { dataUrl: IMAGE_B } })).toEqual({
      version: 2,
      avatar: { kind: 'slot', slot: 0 },
      uploadSlots: [
        { slot: 0, dataUrl: IMAGE_A },
        { slot: 1, dataUrl: IMAGE_B },
      ],
    })
  })

  it('gives an emblem with no kept image an empty slot list', () => {
    expect(migrateAvatarV1ToV2({ avatar: { kind: 'emblem', id: 'seeker' }, savedUpload: null })).toEqual({
      version: 2,
      avatar: { kind: 'emblem', id: 'seeker' },
      uploadSlots: [],
    })
  })
})
