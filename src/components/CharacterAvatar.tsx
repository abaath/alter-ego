import type { EvolutionStage } from '../game/evolution'

interface CharacterAvatarProps {
  name: string
  stage?: EvolutionStage
  size?: number
}

/** Points of a regular octagon centred in the 100x100 viewBox, flat edges top/bottom/left/right. */
function octagon(radius: number): string {
  return Array.from({ length: 8 }, (_, k) => {
    const angle = ((22.5 + 45 * k) * Math.PI) / 180
    return `${(50 + radius * Math.cos(angle)).toFixed(2)},${(50 + radius * Math.sin(angle)).toFixed(2)}`
  }).join(' ')
}

const OUTER_RING = octagon(48)
const FRAME = octagon(44)

/**
 * Octagonal avatar. Stage 1: violet frame. Stage 2: adds a lavender outer ring and glow.
 * Stage 3: adds a gold crest. Stage 4: adds a pulsing gold aura (off for reduced motion).
 */
export function CharacterAvatar({ name, stage = 1, size = 96 }: CharacterAvatarProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={`Avatar for ${name}, evolution stage ${stage} of 4`}
      className={stage >= 2 ? '[filter:drop-shadow(0_0_6px_var(--color-secondary))]' : undefined}
    >
      {stage >= 2 && (
        <polygon points={OUTER_RING} fill="none" strokeWidth="1.5" className="stroke-secondary" />
      )}
      {stage >= 4 && (
        <polygon
          points={OUTER_RING}
          fill="none"
          strokeWidth="2.5"
          className="animate-aura stroke-accent motion-reduce:animate-none"
        />
      )}
      <polygon points={FRAME} strokeWidth="4" strokeLinejoin="miter" className="fill-panel stroke-primary" />
      <circle cx="50" cy="40" r="13" className="fill-secondary" />
      <path d="M26 78c4-14 13-21 24-21s20 7 24 21" className="fill-secondary" />
      {stage >= 3 && (
        <path
          d="M39 27 L42 19 L45 27 Z M46.5 25 L50 15 L53.5 25 Z M55 27 L58 19 L61 27 Z"
          className="fill-accent"
        />
      )}
    </svg>
  )
}
