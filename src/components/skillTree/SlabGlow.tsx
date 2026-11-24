import type { SkillStatus } from '../../types/game'
import { GLOW, breathe } from './glow'

/**
 * Halo behind a chamfered slab. The outer span is NOT clipped and carries the drop-shadow bloom;
 * the inner span is clipped to the same chamfer (inherits --chamfer), so the bloom follows the
 * octagon. It sits below the frame layers (-z-20 vs -z-10), so only the bloom outside the rim shows.
 */
export function SlabGlow({ status, index }: { status: SkillStatus; index: number }) {
  const look = GLOW[status]
  const motion = breathe(index)
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-20 ${look.bloom} ${look.slab} ${motion.className}`}
      style={motion.style}
    >
      <span className="absolute inset-0 frame-clip surface-panel" />
    </span>
  )
}
