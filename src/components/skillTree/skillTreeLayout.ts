// Pure geometry for the skill tree (no React). All numbers are percentages of a branch's width,
// except gate fan segments, which are percentages of the whole tree's width.

export type TreeMode = 'narrow' | 'wide'
type Tier = 1 | 2 | 3

export interface ModeLayout {
  /** Slab width as % of the branch width. */
  nodeWidth: number
  /** Horizontal centre of each tier's slab as % of the branch width. */
  centers: Readonly<Record<Tier, number>>
}

/** A trail piece: from the lower point (bottom of its box) to the upper point (top of its box). */
export interface TrailSegment {
  fromX: number
  toX: number
}

/**
 * narrow (phones): each branch is its own full-width track; slabs zig-zag left/right.
 * wide (desktop): five branch columns side by side; a smaller wiggle inside each column.
 */
export const TREE_LAYOUT: Readonly<Record<TreeMode, ModeLayout>> = {
  narrow: { nodeWidth: 68, centers: { 1: 35, 2: 65, 3: 35 } },
  wide: { nodeWidth: 84, centers: { 1: 42, 2: 58, 3: 42 } },
}

/** Left edge of a tier's slab, as % of the branch width. */
export function nodeLeft(mode: TreeMode, tier: Tier): number {
  const { nodeWidth, centers } = TREE_LAYOUT[mode]
  return centers[tier] - nodeWidth / 2
}

/** Trail from a tier's slab up to the next tier's slab. */
export function tierSegment(mode: TreeMode, lowerTier: 1 | 2): TrailSegment {
  const { centers } = TREE_LAYOUT[mode]
  return { fromX: centers[lowerTier], toX: centers[(lowerTier + 1) as Tier] }
}

/** Trail from the branch's start marker (centre) up to its tier 1 slab. */
export function baseSegment(mode: TreeMode): TrailSegment {
  return { fromX: 50, toX: TREE_LAYOUT[mode].centers[1] }
}

/** Wide layout: trails from the central start gate to the tier 1 slab of each branch column. */
export function gateFanSegments(branchCount: number): TrailSegment[] {
  const columnWidth = 100 / branchCount
  const tier1 = TREE_LAYOUT.wide.centers[1] / 100
  return Array.from({ length: branchCount }, (_, index) => ({
    fromX: 50,
    toX: index * columnWidth + tier1 * columnWidth,
  }))
}

/** SVG path (viewBox 0 0 100 100) for an S-curve from the bottom to the top of its box. */
export function trailPath({ fromX, toX }: TrailSegment): string {
  return `M ${fromX} 100 C ${fromX} 50, ${toX} 50, ${toX} 0`
}
