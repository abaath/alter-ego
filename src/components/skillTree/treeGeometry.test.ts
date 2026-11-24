import { describe, expect, it } from 'vitest'
import type { Cubic } from './treeGeometry'
import { cubicPath, pointAt, sampleCubic, taperedRibbon, widthAt } from './treeGeometry'

const straightUp: Cubic = {
  p0: { x: 0, y: 100 },
  p1: { x: 0, y: 66 },
  p2: { x: 0, y: 33 },
  p3: { x: 0, y: 0 },
}

const curved: Cubic = {
  p0: { x: 50, y: 300 },
  p1: { x: 50, y: 200 },
  p2: { x: 150, y: 150 },
  p3: { x: 220, y: 40 },
}

/** Splits a ribbon path into its left-edge and right-edge points, paired by position along the curve. */
function ribbonPairs(d: string, steps: number) {
  const numbers = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
  const points = []
  for (let i = 0; i < numbers.length; i += 2) points.push({ x: numbers[i], y: numbers[i + 1] })
  const left = points.slice(0, steps + 1)
  const right = points.slice(steps + 1).reverse()
  return { numbers, left, right }
}

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)

describe('pointAt and sampleCubic', () => {
  it('starts at p0 and ends at p3', () => {
    expect(pointAt(curved, 0)).toEqual(curved.p0)
    expect(pointAt(curved, 1)).toEqual(curved.p3)
  })

  it('finds the midpoint of a straight curve', () => {
    const mid = pointAt(straightUp, 0.5)
    expect(mid.x).toBeCloseTo(0)
    expect(mid.y).toBeCloseTo(49.625) // 0.125*100 + 0.375*66 + 0.375*33 + 0.125*0
  })

  it('returns steps + 1 points from p0 to p3', () => {
    const points = sampleCubic(curved, 8)
    expect(points).toHaveLength(9)
    expect(points[0]).toEqual(curved.p0)
    expect(points[8]).toEqual(curved.p3)
  })
})

describe('widthAt', () => {
  it('goes from the start width to the end width', () => {
    expect(widthAt(0, 12, 4)).toBe(12)
    expect(widthAt(1, 12, 4)).toBe(4)
    expect(widthAt(0.5, 12, 4)).toBe(8)
  })
})

describe('taperedRibbon', () => {
  it('is a closed SVG path', () => {
    const d = taperedRibbon(straightUp, 10, 2, 8)
    expect(d.startsWith('M ')).toBe(true)
    expect(d.endsWith(' Z')).toBe(true)
  })

  it('is exactly the start width at the base and the end width at the tip', () => {
    const { left, right } = ribbonPairs(taperedRibbon(straightUp, 10, 2, 8), 8)
    expect(distance(left[0], right[0])).toBeCloseTo(10, 1)
    expect(distance(left[8], right[8])).toBeCloseTo(2, 1)
  })

  it('only gets thinner along a curved limb', () => {
    const { left, right } = ribbonPairs(taperedRibbon(curved, 14, 3, 12), 12)
    for (let i = 1; i <= 12; i += 1) {
      expect(distance(left[i], right[i])).toBeLessThanOrEqual(distance(left[i - 1], right[i - 1]) + 0.05)
    }
  })

  it('contains only finite numbers, even with a control point on top of the start point', () => {
    const degenerate: Cubic = { ...curved, p1: { ...curved.p0 } }
    const { numbers } = ribbonPairs(taperedRibbon(degenerate, 8, 2, 10), 10)
    expect(numbers.length).toBe(2 * 2 * 11)
    expect(numbers.every(Number.isFinite)).toBe(true)
  })
})

describe('cubicPath', () => {
  it('writes the centre line as an SVG cubic', () => {
    expect(cubicPath(curved)).toBe('M 50 300 C 50 200, 150 150, 220 40')
  })
})
