import { describe, expect, it } from 'vitest'
import { ATTRIBUTES } from '../../data/attributes'
import {
  CAPSTONE_BOX,
  MILESTONES,
  ORGANIC_BRANCHES,
  ORGANIC_CANVAS,
  SLAB_BOX,
  SPINE_LAYOUT,
  TRUNK,
  TRUNK_CORRIDOR,
  branchLabelBox,
  milestoneLabelBox,
  milestonePoint,
  slabBox,
} from './organicLayout'
import type { Box } from './organicLayout'
import { pointAt } from './treeGeometry'

const TIERS = [1, 2, 3] as const
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
const allBoxes = ORGANIC_BRANCHES.flatMap((branch) =>
  TIERS.map((tier) => ({ id: `${branch.attribute}-${tier}`, box: slabBox(branch.attribute, tier) })),
)

describe('branches', () => {
  it('has one branch per attribute, in the agreed fork order', () => {
    expect(ORGANIC_BRANCHES.map((b) => b.attribute)).toEqual(['energy', 'strength', 'discipline', 'knowledge', 'confidence'])
    expect(new Set(ORGANIC_BRANCHES.map((b) => b.attribute))).toEqual(new Set(ATTRIBUTES.map((a) => a.key)))
  })

  it('forks at five different heights, climbing in that order (Confidence is the crown)', () => {
    const heights = ORGANIC_BRANCHES.map((b) => b.fork.y)
    expect(new Set(heights).size).toBe(5)
    for (let i = 1; i < heights.length; i += 1) expect(heights[i]).toBeLessThan(heights[i - 1])
    expect(ORGANIC_BRANCHES[4].fork).toEqual(TRUNK.p3)
  })

  it('goes left and right: Energy and Discipline left, Strength and Knowledge right', () => {
    const side = (attribute: string) =>
      Math.sign(ORGANIC_BRANCHES.find((b) => b.attribute === attribute)!.anchors[1].x - ORGANIC_CANVAS.width / 2)
    expect(side('energy')).toBe(-1)
    expect(side('discipline')).toBe(-1)
    expect(side('strength')).toBe(1)
    expect(side('knowledge')).toBe(1)
  })

  it('is not a mirror image: paired left/right branches differ in fork height and shape', () => {
    const [energy, strength, discipline, knowledge] = ORGANIC_BRANCHES
    for (const [left, right] of [[energy, strength], [discipline, knowledge]]) {
      expect(left.fork.y).not.toBe(right.fork.y)
      const mirrored = TIERS.every(
        (tier) => left.anchors[tier].x === ORGANIC_CANVAS.width - right.anchors[tier].x && left.anchors[tier].y === right.anchors[tier].y,
      )
      expect(mirrored).toBe(false)
    }
  })

  it('limbs curve in more than one direction', () => {
    const turns = ORGANIC_BRANCHES.flatMap((b) =>
      b.segments.map(({ p0, p1, p3 }) => Math.sign((p3.x - p0.x) * (p1.y - p0.y) - (p3.y - p0.y) * (p1.x - p0.x))),
    )
    expect(turns).toContain(1)
    expect(turns).toContain(-1)
  })

  it('each limb is one continuous line from its fork through tiers 1, 2 and 3', () => {
    for (const b of ORGANIC_BRANCHES) {
      expect(b.segments).toHaveLength(3)
      expect(b.segments[0].p0).toEqual(b.fork)
      TIERS.forEach((tier, i) => expect(b.segments[i].p3).toEqual(b.anchors[tier]))
      expect(b.segments[1].p0).toEqual(b.segments[0].p3)
      expect(b.segments[2].p0).toEqual(b.segments[1].p3)
    }
  })

  it('every non-crown fork sits on the trunk', () => {
    for (const b of ORGANIC_BRANCHES.slice(0, 4)) {
      const onTrunk = pointAt(TRUNK, b.forkT)
      expect(b.fork.x).toBeCloseTo(onTrunk.x)
      expect(b.fork.y).toBeCloseTo(onTrunk.y)
    }
  })
})

describe('slab reserved boxes', () => {
  it('capstones (tier 3) have bigger boxes than tiers 1 and 2', () => {
    expect(CAPSTONE_BOX.width).toBeGreaterThan(SLAB_BOX.width)
    expect(CAPSTONE_BOX.height).toBeGreaterThan(SLAB_BOX.height)
    expect(slabBox('energy', 3).width).toBe(CAPSTONE_BOX.width)
    expect(slabBox('energy', 1).width).toBe(SLAB_BOX.width)
  })

  it('every box is inside the canvas', () => {
    for (const { box } of allBoxes) {
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(ORGANIC_CANVAS.width)
      expect(box.y + box.height).toBeLessThanOrEqual(ORGANIC_CANVAS.height)
    }
  })

  it('no two boxes overlap', () => {
    for (let i = 0; i < allBoxes.length; i += 1) {
      for (let j = i + 1; j < allBoxes.length; j += 1) {
        expect(overlaps(allBoxes[i].box, allBoxes[j].box), `${allBoxes[i].id} vs ${allBoxes[j].id}`).toBe(false)
      }
    }
  })

  it('no box covers the trunk', () => {
    for (const { id, box } of allBoxes) {
      expect(overlaps(box, TRUNK_CORRIDOR), id).toBe(false)
    }
  })
})

describe('milestones', () => {
  it('marks levels 5, 10 and 15, climbing the trunk in that order', () => {
    expect(MILESTONES.map((m) => m.level)).toEqual([5, 10, 15])
    const ys = MILESTONES.map((m) => milestonePoint(m.level).y)
    expect(ys[1]).toBeLessThan(ys[0])
    expect(ys[2]).toBeLessThan(ys[1])
  })

  it('sits on the trunk', () => {
    for (const m of MILESTONES) {
      const onTrunk = pointAt(TRUNK, m.t)
      expect(milestonePoint(m.level).x).toBeCloseTo(onTrunk.x)
      expect(milestonePoint(m.level).y).toBeCloseTo(onTrunk.y)
    }
  })

  it('labels stay inside the trunk corridor and never under a slab', () => {
    for (const m of MILESTONES) {
      const label = milestoneLabelBox(m.level)
      expect(label.x).toBeGreaterThanOrEqual(TRUNK_CORRIDOR.x)
      expect(label.x + label.width).toBeLessThanOrEqual(TRUNK_CORRIDOR.x + TRUNK_CORRIDOR.width)
      for (const { id, box } of allBoxes) expect(overlaps(label, box), `Lv ${m.level} vs ${id}`).toBe(false)
    }
  })
})

describe('phone spine layout', () => {
  it('slabs are at least 200px wide at 375px (311px minus the 28px trunk strip)', () => {
    expect(SPINE_LAYOUT.slabWidth).toBe(72)
    expect((SPINE_LAYOUT.slabWidth / 100) * (311 - SPINE_LAYOUT.trunkGutter)).toBeGreaterThanOrEqual(200)
  })

  it('zig-zags left and right while staying inside the branch area', () => {
    const { centers, slabWidth } = SPINE_LAYOUT
    for (const tier of TIERS) {
      expect(centers[tier] - slabWidth / 2).toBeGreaterThanOrEqual(0)
      expect(centers[tier] + slabWidth / 2).toBeLessThanOrEqual(100)
    }
    expect(Math.sign(centers[2] - centers[1])).toBe(-Math.sign(centers[3] - centers[2]))
  })
})

describe('branch name labels (wide canvas)', () => {
  const labels = ORGANIC_BRANCHES.map((b) => ({ id: b.attribute, box: branchLabelBox(b.attribute) }))

  it('sit just below each tier 1 slab, inside the canvas', () => {
    for (const b of ORGANIC_BRANCHES) {
      const label = branchLabelBox(b.attribute)
      const slab = slabBox(b.attribute, 1)
      expect(label.y).toBeGreaterThanOrEqual(slab.y + slab.height)
      expect(label.y + label.height).toBeLessThanOrEqual(ORGANIC_CANVAS.height)
    }
  })

  it('never overlap a slab, the trunk, a milestone label or each other', () => {
    for (const { id, box } of labels) {
      for (const slab of allBoxes) expect(overlaps(box, slab.box), `${id} label vs ${slab.id}`).toBe(false)
      expect(overlaps(box, TRUNK_CORRIDOR), `${id} label vs trunk`).toBe(false)
      for (const m of MILESTONES) expect(overlaps(box, milestoneLabelBox(m.level)), `${id} vs Lv ${m.level}`).toBe(false)
    }
    for (let i = 0; i < labels.length; i += 1) {
      for (let j = i + 1; j < labels.length; j += 1) expect(overlaps(labels[i].box, labels[j].box)).toBe(false)
    }
  })
})
