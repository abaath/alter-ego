import { describe, expect, it } from 'vitest'
import { ATTRIBUTES } from '../../data/attributes'
import { SKILLS } from '../../data/skills'
import type { TreeMode } from './skillTreeLayout'
import { TREE_LAYOUT, baseSegment, gateFanSegments, nodeLeft, tierSegment, trailPath } from './skillTreeLayout'

const MODES: TreeMode[] = ['narrow', 'wide']
const TIERS = [1, 2, 3] as const

describe('TREE_LAYOUT', () => {
  it.each(MODES)('%s: every slab stays inside its branch (0 to 100 percent)', (mode) => {
    const { nodeWidth } = TREE_LAYOUT[mode]
    for (const tier of TIERS) {
      expect(nodeLeft(mode, tier)).toBeGreaterThanOrEqual(0)
      expect(nodeLeft(mode, tier) + nodeWidth).toBeLessThanOrEqual(100)
    }
  })

  it.each(MODES)('%s: the trail winds (changes direction between tiers)', (mode) => {
    const { centers } = TREE_LAYOUT[mode]
    const firstTurn = Math.sign(centers[2] - centers[1])
    const secondTurn = Math.sign(centers[3] - centers[2])
    expect(firstTurn).not.toBe(0)
    expect(secondTurn).toBe(-firstTurn)
  })

  it('narrow: slabs are at least 200px wide on a 375px phone (311px after page gutters and tree padding)', () => {
    expect((TREE_LAYOUT.narrow.nodeWidth / 100) * 311).toBeGreaterThanOrEqual(200)
  })

  it('every skill tier in the data has a position', () => {
    for (const skill of SKILLS) {
      expect(TREE_LAYOUT.narrow.centers[skill.tier]).toBeTypeOf('number')
      expect(TREE_LAYOUT.wide.centers[skill.tier]).toBeTypeOf('number')
    }
  })
})

describe('trail segments', () => {
  it.each(MODES)('%s: tier segments join the lower slab to the one above it', (mode) => {
    const { centers } = TREE_LAYOUT[mode]
    expect(tierSegment(mode, 1)).toEqual({ fromX: centers[1], toX: centers[2] })
    expect(tierSegment(mode, 2)).toEqual({ fromX: centers[2], toX: centers[3] })
  })

  it.each(MODES)('%s: the base segment runs from the branch centre up to tier 1', (mode) => {
    expect(baseSegment(mode)).toEqual({ fromX: 50, toX: TREE_LAYOUT[mode].centers[1] })
  })

  it('wide: the gate fans out to the tier 1 slab of every branch, left to right', () => {
    const segments = gateFanSegments(ATTRIBUTES.length)
    expect(segments).toHaveLength(5)
    const columnWidth = 100 / 5
    segments.forEach((segment, index) => {
      expect(segment.fromX).toBe(50)
      expect(segment.toX).toBeCloseTo(index * columnWidth + (TREE_LAYOUT.wide.centers[1] / 100) * columnWidth)
      expect(segment.toX).toBeGreaterThan(0)
      expect(segment.toX).toBeLessThan(100)
    })
    for (let i = 1; i < segments.length; i += 1) {
      expect(segments[i].toX).toBeGreaterThan(segments[i - 1].toX)
    }
  })

  it('trailPath draws an S-curve from the bottom (lower slab) to the top (upper slab)', () => {
    expect(trailPath({ fromX: 34, toX: 66 })).toBe('M 34 100 C 34 50, 66 50, 66 0')
  })
})
