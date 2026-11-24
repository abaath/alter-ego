// Pure layout data for the organic skill tree (no React). Wide layout uses a 1000 x 1500 canvas;
// the SVG viewBox and the absolutely placed slab buttons share these coordinates (as percentages).
import type { AttributeKey } from '../../types/character'
import { pointAt } from './treeGeometry'
import type { Cubic, Point } from './treeGeometry'

type Tier = 1 | 2 | 3

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

export const ORGANIC_CANVAS = { width: 1000, height: 1500 } as const

/** Space reserved for each slab (centred on its anchor), big enough for its tallest likely content. */
export const SLAB_BOX = { width: 170, height: 170 } as const
export const CAPSTONE_BOX = { width: 200, height: 200 } as const

/** Trunk from the START gate (bottom centre) up to the crown, with a gentle S-bend. */
export const TRUNK: Cubic = {
  p0: { x: 500, y: 1490 },
  p1: { x: 470, y: 1200 },
  p2: { x: 540, y: 900 },
  p3: { x: 500, y: 640 },
}
export const TRUNK_WIDTH = { base: 64, top: 26 } as const

/** Strip around the trunk that slabs must leave clear (milestone markers and labels live here). */
export const TRUNK_CORRIDOR: Box = { x: 430, y: 640, width: 140, height: 850 }

/** Limb thickness per segment [start, end]: fork-to-tier-1, tier-1-to-2, tier-2-to-3 (thick limb to thin twig). */
export const LIMB_WIDTHS: readonly (readonly [number, number])[] = [
  [20, 14],
  [14, 9],
  [9, 4],
]

export interface OrganicBranch {
  attribute: AttributeKey
  /** Position along the trunk (0 = gate, 1 = crown) where this branch forks off. */
  forkT: number
  fork: Point
  anchors: Readonly<Record<Tier, Point>>
  /** fork -> tier 1, tier 1 -> tier 2, tier 2 -> tier 3 */
  segments: readonly [Cubic, Cubic, Cubic]
  /** Short decorative spurs with no slab. */
  twigs: readonly Cubic[]
}

const add = (p: Point, dx: number, dy: number): Point => ({ x: p.x + dx, y: p.y + dy })

/** A limb from `from` to `to`, bent by control-point offsets (each branch gets its own curve). */
function limb(from: Point, to: Point, c1: [number, number], c2: [number, number]): Cubic {
  return { p0: from, p1: add(from, c1[0], c1[1]), p2: add(to, c2[0], c2[1]), p3: to }
}

function twig(from: Point, dx: number, dy: number): Cubic {
  return { p0: from, p1: add(from, dx * 0.4, dy * 0.1), p2: add(from, dx * 0.8, dy * 0.6), p3: add(from, dx, dy) }
}

function branch(
  attribute: AttributeKey,
  forkT: number,
  anchors: Record<Tier, Point>,
  bends: [[number, number], [number, number]][],
  twigOffsets: [number, number][],
): OrganicBranch {
  const fork = forkT >= 1 ? TRUNK.p3 : pointAt(TRUNK, forkT)
  const segments = [
    limb(fork, anchors[1], ...bends[0]),
    limb(anchors[1], anchors[2], ...bends[1]),
    limb(anchors[2], anchors[3], ...bends[2]),
  ] as const
  const twigs = twigOffsets.map(([dx, dy], i) => twig(pointAt(segments[i % 2 === 0 ? 1 : 2], 0.5), dx, dy))
  return { attribute, forkT, fork, anchors, segments, twigs }
}

/** Fork order (low to high): Energy left, Strength right, Discipline left, Knowledge right, Confidence crown. */
export const ORGANIC_BRANCHES: readonly OrganicBranch[] = [
  branch(
    'energy',
    0.12,
    { 1: { x: 330, y: 1310 }, 2: { x: 150, y: 1160 }, 3: { x: 134, y: 900 } },
    [[[-60, -10], [70, 40]], [[-70, -10], [40, 60]], [[-50, -80], [-30, 90]]],
    [[-70, -40]],
  ),
  branch(
    'strength',
    0.24,
    { 1: { x: 680, y: 1230 }, 2: { x: 860, y: 1080 }, 3: { x: 880, y: 840 } },
    [[[70, 20], [-80, 30]], [[90, 0], [-30, 70]], [[60, -90], [40, 100]]],
    [[80, -30], [70, -60]],
  ),
  branch(
    'discipline',
    0.45,
    { 1: { x: 345, y: 1000 }, 2: { x: 200, y: 700 }, 3: { x: 289, y: 500 } },
    [[[-50, -40], [60, 20]], [[-90, -60], [-10, 110]], [[10, -90], [-80, 50]]],
    [[-80, 20]],
  ),
  branch(
    'knowledge',
    0.66,
    { 1: { x: 660, y: 890 }, 2: { x: 800, y: 630 }, 3: { x: 711, y: 420 } },
    [[[60, -30], [-70, 10]], [[100, -40], [20, 100]], [[-10, -90], [80, 60]]],
    [[90, -10], [60, -50]],
  ),
  branch(
    'confidence',
    1,
    { 1: { x: 500, y: 520 }, 2: { x: 420, y: 290 }, 3: { x: 540, y: 100 } },
    [[[10, -40], [-10, 40]], [[-20, -80], [30, 90]], [[-20, -90], [-90, 40]]],
    [[70, -30]],
  ),
]

export function slabBox(attribute: AttributeKey, tier: Tier): Box {
  const anchor = ORGANIC_BRANCHES.find((b) => b.attribute === attribute)!.anchors[tier]
  const size = tier === 3 ? CAPSTONE_BOX : SLAB_BOX
  return { x: anchor.x - size.width / 2, y: anchor.y - size.height / 2, width: size.width, height: size.height }
}

/** Visible branch name, just below the branch's tier 1 slab. */
export function branchLabelBox(attribute: AttributeKey): Box {
  const slab = slabBox(attribute, 1)
  return { x: slab.x, y: slab.y + slab.height + 4, width: slab.width, height: 30 }
}

/** Glowing markers on the trunk at the levels where the title and avatar stage change. */
export const MILESTONES: readonly { level: number; t: number }[] = [
  { level: 5, t: 0.35 },
  { level: 10, t: 0.55 },
  { level: 15, t: 0.8 },
]

export function milestonePoint(level: number): Point {
  const milestone = MILESTONES.find((m) => m.level === level)!
  return pointAt(TRUNK, milestone.t)
}

/** Two-line label ("Lv 10" / "Champion") centred under its marker. */
export function milestoneLabelBox(level: number): Box {
  const p = milestonePoint(level)
  return { x: p.x - 50, y: p.y + 18, width: 100, height: 44 }
}

/** Phone layout: a trunk strip on the left; slabs zig-zag in the remaining width (percentages of that width). */
export const SPINE_LAYOUT = {
  trunkGutter: 28,
  slabWidth: 72,
  centers: { 1: 37, 2: 63, 3: 37 } as Readonly<Record<Tier, number>>,
} as const
