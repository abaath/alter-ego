import type { SkillStatus } from '../../types/game'
import { trailPath } from './skillTreeLayout'
import type { TrailSegment } from './skillTreeLayout'

const INNER_STROKE: Record<SkillStatus, string> = {
  locked: 'stroke-secondary/35',
  available: 'stroke-primary',
  unlocked:
    'stroke-accent animate-trail-glow motion-reduce:animate-none [filter:drop-shadow(0_0_4px_var(--color-accent))]',
}

interface SkillTrailProps {
  /** Each piece is coloured by the status of the slab it leads up to. */
  pieces: readonly { segment: TrailSegment; status: SkillStatus }[]
  className?: string
}

/**
 * Carved trail between slabs (decorative, aria-hidden). The viewBox stretches to the box
 * (preserveAspectRatio none) while non-scaling-stroke keeps line widths constant, so the curve
 * lines up with slabs placed at the same percentages at any screen width.
 * Locked: dim dashed. Available: violet. Unlocked: glowing gold.
 */
export function SkillTrail({ pieces, className = '' }: SkillTrailProps) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className={`block w-full ${className}`}>
      {pieces.map(({ segment, status }, index) => {
        const d = trailPath(segment)
        return (
          <g key={index} fill="none">
            <path d={d} vectorEffect="non-scaling-stroke" strokeWidth="11" className="stroke-secondary/15" />
            <path d={d} vectorEffect="non-scaling-stroke" strokeWidth="9" className="stroke-bg" />
            <path
              d={d}
              vectorEffect="non-scaling-stroke"
              strokeWidth={status === 'unlocked' ? 3 : 2.5}
              strokeDasharray={status === 'locked' ? '5 5' : undefined}
              className={INNER_STROKE[status]}
            />
          </g>
        )
      })}
    </svg>
  )
}
