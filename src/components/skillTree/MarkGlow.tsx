import type { SkillStatus } from '../../types/game'
import { GLOW, breathe } from './glow'

interface MarkGlowProps {
  status: SkillStatus
  index: number
  viewBox: string
  width: number
  height: number
  /** Outline of the gem or crest; the bloom is cast by this shape. */
  points: string
}

/**
 * Breathing bloom behind a gem or crest: a copy of its silhouette with a drop-shadow, placed
 * underneath the real mark so only the halo shows and the mark itself never dims.
 */
export function MarkGlow({ status, index, viewBox, width, height, points }: MarkGlowProps) {
  const look = GLOW[status]
  const motion = breathe(index)
  return (
    <svg
      viewBox={viewBox}
      width={width}
      height={height}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-visible ${look.bloom} ${look.mark} ${motion.className}`}
      style={motion.style}
    >
      <polygon points={points} className="fill-panel" />
    </svg>
  )
}
