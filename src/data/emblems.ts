import type { AvatarChoice, EmblemId } from '../types/character'

/** Palette tones an emblem may use; EmblemArt maps them to fill-* token classes. */
export const EMBLEM_TONES = ['secondary', 'primary', 'accent', 'bg'] as const
export type EmblemTone = (typeof EMBLEM_TONES)[number]

type Point = readonly [number, number]

export type EmblemShape =
  | { kind: 'polygon'; points: readonly Point[]; tone: EmblemTone }
  | { kind: 'circle'; cx: number; cy: number; r: number; tone: EmblemTone }
  /** Only the classic Seeker silhouette uses a curved path. */
  | { kind: 'path'; d: string; tone: EmblemTone }

export interface EmblemDefinition {
  id: EmblemId
  name: string
  shapes: readonly EmblemShape[]
}

function poly(tone: EmblemTone, ...points: Point[]): EmblemShape {
  return { kind: 'polygon', points, tone }
}

/** Points along a circle from `from` to `to` degrees (0 = right, 90 = down), rounded to 0.1. */
function arc(cx: number, cy: number, r: number, from: number, to: number, steps: number): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180
    return [Math.round((cx + r * Math.cos(a)) * 10) / 10, Math.round((cy + r * Math.sin(a)) * 10) / 10] as const
  })
}

/**
 * Faceted crescent for the Oracle: an outer arc (centre 50,50, r 27) between tips at +-50 degrees,
 * back along an inner arc (centre 62,50) through the same tips, so the hollow opens to the right.
 */
const CRESCENT: Point[] = [...arc(50, 50, 27, 50, 310, 10), ...arc(62, 50, 21.4, 284.6, 75.4, 8).slice(1, -1)]

/**
 * Original angular emblems drawn from simple shapes in a 100x100 box (the avatar frame's inner
 * edge is about 38 units from the centre). Not based on any existing artwork.
 */
export const EMBLEMS: readonly EmblemDefinition[] = [
  {
    id: 'seeker',
    name: 'Seeker',
    shapes: [
      { kind: 'circle', cx: 50, cy: 40, r: 13, tone: 'secondary' },
      { kind: 'path', d: 'M26 78c4-14 13-21 24-21s20 7 24 21', tone: 'secondary' },
    ],
  },
  {
    id: 'vanguard',
    name: 'Vanguard',
    shapes: [
      poly('secondary', [30, 24], [70, 24], [70, 52], [50, 76], [30, 52]),
      poly('primary', [36, 40], [50, 50], [64, 40], [64, 47], [50, 57], [36, 47]),
      poly('accent', [50, 27], [54, 31], [50, 35], [46, 31]),
    ],
  },
  {
    id: 'sage',
    name: 'Sage',
    shapes: [
      poly('secondary', [26, 34], [48, 38], [48, 72], [26, 68]),
      poly('secondary', [52, 38], [74, 34], [74, 68], [52, 72]),
      poly('primary', [48, 38], [52, 38], [52, 72], [48, 72]),
      poly('accent', [50, 20], [55, 26], [50, 32], [45, 26]),
    ],
  },
  {
    id: 'warden',
    name: 'Warden',
    shapes: [
      poly(
        'secondary',
        [32, 24], [39, 24], [39, 30], [46, 30], [46, 24], [54, 24], [54, 30], [61, 30], [61, 24], [68, 24],
        [68, 36], [64, 36], [64, 76], [36, 76], [36, 36], [32, 36],
      ),
      poly('bg', [44, 76], [44, 60], [50, 54], [56, 60], [56, 76]),
      poly('accent', [48, 41], [52, 41], [52, 47], [48, 47]),
    ],
  },
  {
    id: 'striker',
    name: 'Striker',
    shapes: [
      poly('secondary', [30, 34], [50, 22], [70, 34], [70, 41], [50, 29], [30, 41]),
      poly('primary', [30, 48], [50, 36], [70, 48], [70, 55], [50, 43], [30, 55]),
      poly('accent', [55, 52], [43, 66], [49, 66], [45, 78], [57, 62], [51, 62]),
    ],
  },
  {
    id: 'oracle',
    name: 'Oracle',
    shapes: [
      poly('secondary', ...CRESCENT),
      poly('accent', [66, 24], [69, 33], [78, 36], [69, 39], [66, 48], [63, 39], [54, 36], [63, 33]),
    ],
  },
]

export function getEmblem(id: EmblemId): EmblemDefinition {
  return EMBLEMS.find((emblem) => emblem.id === id) ?? EMBLEMS[0]
}

/** Short spoken description for the avatar's label, e.g. "Warden emblem" or "custom image (me hiking)". */
export function describeAvatar(avatar: AvatarChoice): string {
  if (avatar.kind === 'emblem') return `${getEmblem(avatar.id).name} emblem`
  return avatar.description ? `custom image (${avatar.description})` : 'custom image'
}
