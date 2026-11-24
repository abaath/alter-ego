import type { SkillStatus } from '../../types/game'
import { MarkGlow } from './MarkGlow'

const CREST_LOOK: Record<SkillStatus, string> = {
  locked: 'fill-panel stroke-secondary/50',
  available: 'fill-primary/30 stroke-primary',
  unlocked: 'fill-accent stroke-accent',
}

const CREST = '3,21 9,7 17,15 28,1 39,15 47,7 53,21'

/**
 * Decorative angular crest above a capstone (branch summit) slab, with the same breathing halo as
 * its slab. aria-hidden; the slab label carries the state.
 */
export function Crest({ status, glowIndex = 0 }: { status: SkillStatus; glowIndex?: number }) {
  return (
    <span className="relative block h-[22px] w-14">
      <MarkGlow status={status} index={glowIndex} viewBox="0 0 56 22" width={56} height={22} points={CREST} />
      <svg viewBox="0 0 56 22" width="56" height="22" aria-hidden="true" className="relative">
        <polygon points={CREST} strokeWidth="1.5" strokeLinejoin="miter" className={CREST_LOOK[status]} />
      </svg>
    </span>
  )
}
