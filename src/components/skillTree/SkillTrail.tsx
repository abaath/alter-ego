import type { SkillStatus } from '../../types/game'
import { breathe } from './glow'
import { trailPath } from './skillTreeLayout'
import type { TrailSegment } from './skillTreeLayout'

/**
 * Every trail is the same carved glowing vein: a dark channel, a soft bloom and a bright inner vein.
 * State is shown by colour and intensity only (no dashes): unlocked gold and bright, available violet,
 * locked a dim lavender ember. The slab icon and status text also carry the state.
 */
const VEIN: Record<SkillStatus, { stroke: string; intensity: string; veinWidth: number }> = {
  unlocked: { stroke: 'stroke-accent', intensity: 'opacity-100', veinWidth: 3 },
  available: { stroke: 'stroke-primary', intensity: 'opacity-90', veinWidth: 2.5 },
  locked: { stroke: 'stroke-secondary', intensity: 'opacity-40', veinWidth: 2 },
}

/** Shared soft-glow filter for the wide canvas (uniformly scaled, so the blur keeps its shape). */
export function VeinBloomFilter({ id }: { id: string }) {
  return (
    <defs>
      <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="5" />
      </filter>
    </defs>
  )
}

interface OrganicVeinProps {
  /** Filled tapered limb body (the carved channel). */
  ribbon: string
  /** Centre line of the limb (bloom and bright vein follow it). */
  centerline: string
  status: SkillStatus
  index: number
  bloomFilterId: string
}

/** One limb segment on the wide canvas: tapered channel, blurred bloom, bright vein. */
export function OrganicVein({ ribbon, centerline, status, index, bloomFilterId }: OrganicVeinProps) {
  const look = VEIN[status]
  const motion = breathe(index)
  return (
    <g>
      <path d={ribbon} strokeWidth="1.5" className="fill-bg stroke-secondary/20" />
      <g className={look.intensity}>
        <path
          d={centerline}
          fill="none"
          strokeWidth={look.veinWidth * 4}
          strokeLinecap="round"
          filter={`url(#${bloomFilterId})`}
          className={`${look.stroke} ${motion.className}`}
          style={motion.style}
          opacity={0.6}
        />
        <path
          d={centerline}
          fill="none"
          strokeWidth={look.veinWidth}
          strokeLinecap="round"
          className={`${look.stroke} ${motion.className}`}
          style={motion.style}
        />
      </g>
    </g>
  )
}

interface SkillTrailProps {
  /** Each piece is coloured by the status of the slab it leads up to. */
  pieces: readonly { segment: TrailSegment; status: SkillStatus }[]
  /** Width of the carved channel in screen pixels (thicker near the trunk, thinner towards the twigs). */
  channelWidth?: number
  /** Offset for the staggered shimmer so neighbouring strips do not breathe in sync. */
  index?: number
  className?: string
}

/**
 * Stand-alone vein strip for the phone layout. The viewBox stretches to the box
 * (preserveAspectRatio none) and non-scaling-stroke keeps widths constant; because the strip is
 * stretched, the bloom is drawn as wide faint strokes instead of a blur filter.
 */
export function SkillTrail({ pieces, channelWidth = 9, index = 0, className = '' }: SkillTrailProps) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className={`block w-full ${className}`}>
      {pieces.map(({ segment, status }, i) => {
        const d = trailPath(segment)
        const look = VEIN[status]
        const motion = breathe(index + i)
        return (
          <g key={i} fill="none">
            <path d={d} vectorEffect="non-scaling-stroke" strokeWidth={channelWidth + 2} className="stroke-secondary/15" />
            <path d={d} vectorEffect="non-scaling-stroke" strokeWidth={channelWidth} className="stroke-bg" />
            <g className={look.intensity}>
              <path
                d={d}
                vectorEffect="non-scaling-stroke"
                strokeWidth={look.veinWidth * 3}
                opacity={0.25}
                className={`${look.stroke} ${motion.className}`}
                style={motion.style}
              />
              <path
                d={d}
                vectorEffect="non-scaling-stroke"
                strokeWidth={look.veinWidth}
                className={`${look.stroke} ${motion.className}`}
                style={motion.style}
              />
            </g>
          </g>
        )
      })}
    </svg>
  )
}
