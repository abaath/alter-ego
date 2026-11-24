import type { SkillStatus } from '../../types/game'

const SOCKET_STROKE: Record<SkillStatus, string> = {
  locked: 'stroke-secondary/40',
  available: 'stroke-primary',
  unlocked: 'stroke-accent',
}

/**
 * Diamond gem socket set into the top of a skill slab (decorative; the slab's label states the status).
 * Locked: empty dark socket. Available: violet gem outline that pulses (off for reduced motion).
 * Unlocked: faceted gold gem with a glow.
 */
export function GemSocket({ status }: { status: SkillStatus }) {
  return (
    <svg
      viewBox="0 0 28 28"
      width="28"
      height="28"
      aria-hidden="true"
      className={status === 'unlocked' ? '[filter:drop-shadow(0_0_6px_var(--color-accent))]' : undefined}
    >
      <polygon points="14,1 27,14 14,27 1,14" strokeWidth="1.5" className={`fill-bg ${SOCKET_STROKE[status]}`} />
      {status === 'locked' && <polygon points="14,7 21,14 14,21 7,14" className="fill-panel" />}
      {status === 'available' && (
        <polygon
          points="14,6 22,14 14,22 6,14"
          strokeWidth="1.5"
          className="animate-gem-pulse fill-primary/30 stroke-primary motion-reduce:animate-none"
        />
      )}
      {status === 'unlocked' && (
        <>
          <polygon points="14,5 14,14 5,14" className="fill-accent" />
          <polygon points="14,5 23,14 14,14" className="fill-accent/80" />
          <polygon points="5,14 14,14 14,23" className="fill-accent/60" />
          <polygon points="14,14 23,14 14,23" className="fill-accent/90" />
          <polygon points="11,10 14,7 14,11" className="fill-fg/70" />
        </>
      )}
    </svg>
  )
}
