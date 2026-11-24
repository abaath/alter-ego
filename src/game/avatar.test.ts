import { describe, expect, it } from 'vitest'
import {
  AVATAR_SIZE,
  DEFAULT_AVATAR,
  EMBLEM_IDS,
  MAX_AVATAR_DATA_URL_LENGTH,
  MAX_AVATAR_DESCRIPTION_LENGTH,
  MAX_AVATAR_FILE_BYTES,
  MAX_AVATAR_PIXELS,
  MAX_AVATAR_SIDE,
  MIN_AVATAR_SIDE,
  coverCrop,
  detectImageType,
  isAvatarDataUrl,
  normalizeAvatarDescription,
  parseAvatar,
  parseSavedUpload,
  resolveAvatar,
  resolveSavedUpload,
  validateAvatarFile,
  validateDimensions,
} from './avatar'

/** Builds a byte array from numbers and/or ASCII strings, e.g. bytes('RIFF', 0, 0, 0, 0, 'WEBP'). */
function bytes(...parts: (number | string)[]): Uint8Array {
  const out: number[] = []
  for (const part of parts) {
    if (typeof part === 'number') out.push(part)
    else for (const ch of part) out.push(ch.charCodeAt(0))
  }
  return new Uint8Array(out)
}

const PNG = bytes(0x89, 'PNG', 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13)
const JPEG = bytes(0xff, 0xd8, 0xff, 0xe0, 0, 16, 'JFIF')
const WEBP = bytes('RIFF', 0x24, 0, 0, 0, 'WEBPVP8 ')
const SVG = bytes('<svg xmlns="http://www.w3.org/2000/svg">')
const GIF = bytes('GIF89a', 1, 0, 1, 0)

describe('detectImageType', () => {
  it.each([
    ['PNG signature', PNG, 'png'],
    ['JPEG signature', JPEG, 'jpeg'],
    ['WebP RIFF....WEBP header', WEBP, 'webp'],
  ] as const)('recognises a %s', (_label, head, type) => {
    expect(detectImageType(head)).toBe(type)
  })

  it.each([
    ['SVG markup', SVG],
    ['GIF', GIF],
    ['an empty file', new Uint8Array()],
    ['a RIFF file that is not WebP (WAV)', bytes('RIFF', 0x24, 0, 0, 0, 'WAVEfmt ')],
    ['a truncated PNG signature', bytes(0x89, 'PN')],
    ['a truncated WebP header', bytes('RIFF', 0, 0, 0, 0, 'WE')],
  ])('returns null for %s', (_label, head) => {
    expect(detectImageType(head)).toBeNull()
  })
})

describe('validateAvatarFile', () => {
  it.each([
    ['PNG', 'image/png', PNG, 'png'],
    ['JPEG', 'image/jpeg', JPEG, 'jpeg'],
    ['WebP', 'image/webp', WEBP, 'webp'],
  ] as const)('accepts a %s whose contents match its type', (_label, mimeType, head, type) => {
    expect(validateAvatarFile({ mimeType, size: 120_000, head })).toEqual({ ok: true, type })
  })

  it('accepts an upper-case MIME type', () => {
    expect(validateAvatarFile({ mimeType: 'IMAGE/PNG', size: 1000, head: PNG })).toEqual({ ok: true, type: 'png' })
  })

  it.each([
    ['an SVG', 'image/svg+xml', SVG],
    ['a GIF', 'image/gif', GIF],
    ['a file with no MIME type', '', PNG],
    ['a PDF', 'application/pdf', bytes('%PDF-1.7')],
  ])('rejects %s as the wrong type', (_label, mimeType, head) => {
    expect(validateAvatarFile({ mimeType, size: 1000, head })).toEqual({
      ok: false,
      reason: 'Use a PNG, JPEG or WebP image',
    })
  })

  it('accepts a file of exactly 5 MB', () => {
    expect(MAX_AVATAR_FILE_BYTES).toBe(5 * 1024 * 1024)
    expect(validateAvatarFile({ mimeType: 'image/png', size: MAX_AVATAR_FILE_BYTES, head: PNG }).ok).toBe(true)
  })

  it('rejects a file one byte over 5 MB', () => {
    expect(validateAvatarFile({ mimeType: 'image/png', size: MAX_AVATAR_FILE_BYTES + 1, head: PNG })).toEqual({
      ok: false,
      reason: 'Image must be 5 MB or smaller',
    })
  })

  it('rejects an SVG renamed to .png (the MIME type says PNG, the bytes say otherwise)', () => {
    expect(validateAvatarFile({ mimeType: 'image/png', size: 1000, head: SVG })).toEqual({
      ok: false,
      reason: "File contents don't match its type",
    })
  })

  it('rejects a real image whose MIME type names a different format', () => {
    expect(validateAvatarFile({ mimeType: 'image/jpeg', size: 1000, head: PNG })).toEqual({
      ok: false,
      reason: "File contents don't match its type",
    })
  })

  it('rejects an empty file with its own message', () => {
    expect(validateAvatarFile({ mimeType: 'image/png', size: 0, head: new Uint8Array() })).toEqual({
      ok: false,
      reason: 'That file is empty',
    })
  })

  it('still reports the wrong type first for an empty SVG', () => {
    expect(validateAvatarFile({ mimeType: 'image/svg+xml', size: 0, head: new Uint8Array() })).toEqual({
      ok: false,
      reason: 'Use a PNG, JPEG or WebP image',
    })
  })
})

describe('validateDimensions', () => {
  it('uses the agreed limits', () => {
    expect([MIN_AVATAR_SIDE, MAX_AVATAR_SIDE, MAX_AVATAR_PIXELS]).toEqual([64, 8192, 40_000_000])
  })

  it.each([
    ['the smallest allowed square', 64, 64],
    ['a phone photo', 4032, 3024],
    ['a long panorama inside both limits', 8192, 4000],
  ])('accepts %s (%i x %i)', (_label, w, h) => {
    expect(validateDimensions(w, h)).toEqual({ ok: true })
  })

  it.each([
    ['63 px wide', 63, 500],
    ['63 px tall', 500, 63],
  ])('rejects an image %s', (_label, w, h) => {
    expect(validateDimensions(w, h)).toEqual({ ok: false, reason: 'Image must be at least 64 x 64 pixels' })
  })

  it.each([
    ['one side over 8192 px', 8193, 100],
    ['over 40 megapixels with both sides inside 8192 px', 8000, 5001],
    ['8192 x 8192 (67 megapixels)', 8192, 8192],
  ])('rejects an image with %s', (_label, w, h) => {
    expect(validateDimensions(w, h)).toEqual({
      ok: false,
      reason: 'Image is too large (max 8192 px per side, 40 megapixels)',
    })
  })

  it.each([
    ['zero', 0, 100],
    ['negative', -5, 100],
    ['NaN', Number.NaN, 100],
    ['infinite', Number.POSITIVE_INFINITY, 100],
  ])('rejects a %s size as unreadable', (_label, w, h) => {
    expect(validateDimensions(w, h)).toEqual({ ok: false, reason: "Couldn't read that image's size" })
  })
})

describe('coverCrop', () => {
  it('outputs 256 px by default', () => {
    expect(AVATAR_SIZE).toBe(256)
    expect(coverCrop(512, 512).target).toBe(256)
  })

  it('keeps the whole of a square image', () => {
    expect(coverCrop(1000, 1000)).toEqual({ sx: 0, sy: 0, size: 1000, target: 256 })
  })

  it('cuts equal strips off the left and right of a landscape image', () => {
    expect(coverCrop(4032, 3024)).toEqual({ sx: 504, sy: 0, size: 3024, target: 256 })
  })

  it('cuts equal strips off the top and bottom of a portrait image', () => {
    expect(coverCrop(600, 1000)).toEqual({ sx: 0, sy: 200, size: 600, target: 256 })
  })

  it('rounds an odd leftover down to whole pixels', () => {
    expect(coverCrop(1001, 500)).toEqual({ sx: 250, sy: 0, size: 500, target: 256 })
  })

  it('scales a small image up to the target (64 px in, 256 px out)', () => {
    expect(coverCrop(64, 64)).toEqual({ sx: 0, sy: 0, size: 64, target: 256 })
  })

  it('accepts a custom target size', () => {
    expect(coverCrop(300, 200, 128)).toEqual({ sx: 50, sy: 0, size: 200, target: 128 })
  })

  it('always keeps the crop inside the source image', () => {
    for (const [w, h] of [[64, 8192], [8192, 64], [333, 777], [4001, 3]]) {
      const { sx, sy, size } = coverCrop(w, h)
      expect(sx + size).toBeLessThanOrEqual(w)
      expect(sy + size).toBeLessThanOrEqual(h)
      expect(Math.min(sx, sy)).toBeGreaterThanOrEqual(0)
    }
  })
})

const TINY_WEBP = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA='

describe('emblems and the default avatar', () => {
  it('lists the six built-in emblems, seeker first', () => {
    expect(EMBLEM_IDS).toEqual(['seeker', 'vanguard', 'sage', 'warden', 'striker', 'oracle'])
  })

  it('defaults to the seeker emblem (the classic silhouette)', () => {
    expect(DEFAULT_AVATAR).toEqual({ kind: 'emblem', id: 'seeker' })
  })
})

describe('isAvatarDataUrl', () => {
  it.each([
    ['WebP', TINY_WEBP],
    ['JPEG', 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='],
    ['PNG', 'data:image/png;base64,iVBORw0KGgo='],
  ])('accepts a well-formed %s data URL', (_label, url) => {
    expect(isAvatarDataUrl(url)).toBe(true)
  })

  it.each([
    ['an SVG data URL', 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='],
    ['a GIF data URL', 'data:image/gif;base64,R0lGODlhAQABAAAAACw='],
    ['a javascript: URL', 'javascript:alert(1)'],
    ['an https URL', 'https://example.com/me.png'],
    ['a data URL that is not base64', 'data:image/png,rawbytes'],
    ['base64 with illegal characters', 'data:image/png;base64,iVBOR<script>w0KGgo='],
    ['base64 with a bad length', 'data:image/png;base64,iVBORw0KGgo'],
    ['an empty payload', 'data:image/png;base64,'],
    ['an empty string', ''],
  ])('rejects %s', (_label, url) => {
    expect(isAvatarDataUrl(url)).toBe(false)
  })

  it('accepts a data URL of exactly the size limit and rejects one 4 characters longer', () => {
    expect(MAX_AVATAR_DATA_URL_LENGTH).toBe(200_000)
    const prefix = 'data:image/webp;base64,'
    const fill = (n: number) => prefix + 'A'.repeat(n - prefix.length)
    const atLimit = fill(MAX_AVATAR_DATA_URL_LENGTH - ((MAX_AVATAR_DATA_URL_LENGTH - prefix.length) % 4))
    expect(isAvatarDataUrl(atLimit)).toBe(true)
    expect(isAvatarDataUrl(fill(atLimit.length + 4))).toBe(false)
  })
})

describe('normalizeAvatarDescription', () => {
  it('trims and collapses whitespace', () => {
    expect(normalizeAvatarDescription('  me   at the  summit ')).toBe('me at the summit')
  })

  it('caps the description at 80 characters', () => {
    expect(MAX_AVATAR_DESCRIPTION_LENGTH).toBe(80)
    expect(normalizeAvatarDescription('x'.repeat(120))).toHaveLength(80)
  })

  it('returns an empty string when only whitespace is given', () => {
    expect(normalizeAvatarDescription('   ')).toBe('')
  })
})

describe('parseAvatar', () => {
  it.each(EMBLEM_IDS.map((id) => [id]))('accepts the %s emblem', (id) => {
    expect(parseAvatar({ kind: 'emblem', id })).toEqual({ kind: 'emblem', id })
  })

  it('accepts an upload and keeps a cleaned description', () => {
    expect(parseAvatar({ kind: 'upload', dataUrl: TINY_WEBP, description: '  me  hiking ' })).toEqual({
      kind: 'upload',
      dataUrl: TINY_WEBP,
      description: 'me hiking',
    })
  })

  it('accepts an upload without a description and drops a blank or non-string one', () => {
    const plain = { kind: 'upload', dataUrl: TINY_WEBP }
    expect(parseAvatar(plain)).toEqual(plain)
    expect(parseAvatar({ ...plain, description: '   ' })).toEqual(plain)
    expect(parseAvatar({ ...plain, description: 42 })).toEqual(plain)
  })

  it('drops unknown extra fields', () => {
    expect(parseAvatar({ kind: 'emblem', id: 'sage', extra: '<script>' })).toEqual({ kind: 'emblem', id: 'sage' })
  })

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['a string', 'seeker'],
    ['a number', 7],
    ['an array', [{ kind: 'emblem', id: 'seeker' }]],
    ['an unknown kind', { kind: 'gif', id: 'seeker' }],
    ['an unknown emblem', { kind: 'emblem', id: 'dragon' }],
    ['an emblem with no id', { kind: 'emblem' }],
    ['an upload with a javascript: URL', { kind: 'upload', dataUrl: 'javascript:alert(1)' }],
    ['an upload with an SVG data URL', { kind: 'upload', dataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }],
    ['an upload with malformed base64', { kind: 'upload', dataUrl: 'data:image/png;base64,@@@' }],
    [
      'an upload over the size limit',
      { kind: 'upload', dataUrl: 'data:image/webp;base64,' + 'A'.repeat(MAX_AVATAR_DATA_URL_LENGTH) },
    ],
  ])('returns null for %s', (_label, value) => {
    expect(parseAvatar(value)).toBeNull()
  })
})

describe('resolveAvatar', () => {
  it('returns the saved choice when it is valid', () => {
    expect(resolveAvatar({ avatar: { kind: 'emblem', id: 'oracle' } })).toEqual({ kind: 'emblem', id: 'oracle' })
  })

  it('falls back to the default emblem when the avatar is missing (older saves)', () => {
    expect(resolveAvatar({})).toEqual(DEFAULT_AVATAR)
  })

  it('falls back to the default emblem when the avatar is corrupted', () => {
    expect(resolveAvatar({ avatar: { kind: 'upload', dataUrl: 'not-a-data-url' } })).toEqual(DEFAULT_AVATAR)
  })
})

describe('parseSavedUpload', () => {
  it('accepts a valid saved image and cleans its description', () => {
    expect(parseSavedUpload({ dataUrl: TINY_WEBP, description: '  me   hiking ' })).toEqual({
      dataUrl: TINY_WEBP,
      description: 'me hiking',
    })
  })

  it('accepts a saved image without a description and drops unknown fields', () => {
    expect(parseSavedUpload({ dataUrl: TINY_WEBP, kind: 'emblem', extra: 1 })).toEqual({ dataUrl: TINY_WEBP })
  })

  it.each([
    ['null', null],
    ['a string', TINY_WEBP],
    ['no dataUrl', { description: 'x' }],
    ['an SVG data URL', { dataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }],
    ['a remote URL', { dataUrl: 'https://example.com/me.png' }],
    ['malformed base64', { dataUrl: 'data:image/png;base64,@@@' }],
    ['over the size limit', { dataUrl: 'data:image/webp;base64,' + 'A'.repeat(MAX_AVATAR_DATA_URL_LENGTH) }],
  ])('returns null for %s', (_label, value) => {
    expect(parseSavedUpload(value)).toBeNull()
  })
})

describe('resolveSavedUpload', () => {
  it('returns the saved image when it is valid', () => {
    expect(resolveSavedUpload({ savedUpload: { dataUrl: TINY_WEBP } })).toEqual({ dataUrl: TINY_WEBP })
  })

  it('returns null when there is no saved image', () => {
    expect(resolveSavedUpload({})).toBeNull()
  })

  it('returns null (no "Your image" tile) when the saved image is corrupted', () => {
    expect(resolveSavedUpload({ savedUpload: { dataUrl: 'javascript:alert(1)' } })).toBeNull()
  })
})
