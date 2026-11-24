import type { EvolutionStage } from '../game/evolution'

interface CharacterAvatarProps {
  name: string
  stage?: EvolutionStage
  size?: number
}

/**
 * Stage 1: violet ring. Stage 2: adds a lavender outer ring and glow.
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
        <circle cx="50" cy="50" r="47.5" fill="none" strokeWidth="1.5" className="stroke-secondary" />
      )}
      {stage >= 4 && (
        <circle
          cx="50"
          cy="50"
          r="47.5"
          fill="none"
          strokeWidth="2.5"
          className="animate-aura stroke-accent motion-reduce:animate-none"
        />
      )}
      <circle cx="50" cy="50" r="42" strokeWidth="4" className="fill-panel stroke-primary" />
      <circle cx="50" cy="40" r="14" className="fill-secondary" />
      <path d="M24 80c4-15 14-22 26-22s22 7 26 22" className="fill-secondary" />
      {stage >= 3 && (
        <path
          d="M39 25 L42 17 L45 25 Z M46.5 23 L50 13 L53.5 23 Z M55 25 L58 17 L61 25 Z"
          className="fill-accent"
        />
      )}
    </svg>
  )
}
