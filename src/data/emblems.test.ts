import { describe, expect, it } from 'vitest'
import { EMBLEM_IDS } from '../game/avatar'
import { EMBLEMS, EMBLEM_TONES, describeAvatar, getEmblem } from './emblems'

/**
 * Distance from the centre of the 100x100 viewBox in the "octagon metric" (flat edges top, bottom,
 * left and right). Shapes must stay inside the avatar frame's inner edge (apothem about 38.6).
 */
function octagonDistance(x: number, y: number): number {
  const dx = Math.abs(x - 50)
  const dy = Math.abs(y - 50)
  return Math.max(dx, dy, (dx + dy) / Math.SQRT2)
}
const INNER_LIMIT = 38

describe('EMBLEMS', () => {
  it('has one entry per emblem id, in picker order', () => {
    expect(EMBLEMS.map((e) => e.id)).toEqual(EMBLEM_IDS)
  })

  it('gives every emblem a unique, non-empty name', () => {
    const names = EMBLEMS.map((e) => e.name)
    expect(names.every((n) => n.trim().length > 0)).toBe(true)
    expect(new Set(names).size).toBe(names.length)
  })

  it('names the default emblem Seeker', () => {
    expect(getEmblem('seeker').name).toBe('Seeker')
  })

  it('builds every emblem from at least two shapes in palette tones only', () => {
    for (const emblem of EMBLEMS) {
      expect(emblem.shapes.length, emblem.id).toBeGreaterThanOrEqual(2)
      for (const shape of emblem.shapes) expect(EMBLEM_TONES, emblem.id).toContain(shape.tone)
    }
  })

  it('keeps every polygon point and circle inside the avatar frame', () => {
    for (const emblem of EMBLEMS) {
      for (const shape of emblem.shapes) {
        if (shape.kind === 'polygon') {
          expect(shape.points.length, emblem.id).toBeGreaterThanOrEqual(3)
          for (const [x, y] of shape.points) expect(octagonDistance(x, y), `${emblem.id} (${x}, ${y})`).toBeLessThanOrEqual(INNER_LIMIT)
        } else if (shape.kind === 'circle') {
          expect(octagonDistance(shape.cx, shape.cy) + shape.r, emblem.id).toBeLessThanOrEqual(INNER_LIMIT)
        }
      }
    }
  })

  it('uses a free-form path only for the classic Seeker silhouette, with plain path commands', () => {
    for (const emblem of EMBLEMS) {
      for (const shape of emblem.shapes) {
        if (shape.kind !== 'path') continue
        expect(emblem.id).toBe('seeker')
        expect(shape.d).toMatch(/^[MmCcSsLlZz0-9 .,-]+$/)
      }
    }
  })
})

describe('describeAvatar', () => {
  it('names an emblem', () => {
    expect(describeAvatar({ kind: 'emblem', id: 'warden' })).toBe('Warden emblem')
  })

  it('calls an upload a custom image', () => {
    expect(describeAvatar({ kind: 'upload', dataUrl: 'data:image/png;base64,iVBORw0KGgo=' })).toBe('custom image')
  })

  it('adds the description to a custom image when there is one', () => {
    expect(
      describeAvatar({ kind: 'upload', dataUrl: 'data:image/png;base64,iVBORw0KGgo=', description: 'me hiking' }),
    ).toBe('custom image (me hiking)')
  })
})
