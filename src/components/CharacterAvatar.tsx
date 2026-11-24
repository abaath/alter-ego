import { useId } from 'react'
import { describeAvatar } from '../data/emblems'
import { DEFAULT_AVATAR } from '../game/avatar'
import type { EvolutionStage } from '../game/evolution'
import type { AvatarChoice } from '../types/character'
import { EmblemArt } from './avatar/EmblemArt'

interface CharacterAvatarProps {
  name: string
  stage?: EvolutionStage
  size?: number
  /** Already resolved (see resolveAvatar); defaults to the Seeker emblem. */
  avatar?: AvatarChoice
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
/** Inner edge of the 4-unit frame stroke; uploaded images are clipped to this. */
const INNER = octagon(42)

/**
 * Octagonal avatar: the evolution frames wrap whichever avatar is chosen (emblem or uploaded image).
 * Stage 1: violet frame. Stage 2: adds a lavender outer ring and glow.
 * Stage 3: adds a gold crest sitting on the frame's top edge. Stage 4: adds a pulsing gold aura
 * (off for reduced motion).
 */
export function CharacterAvatar({ name, stage = 1, size = 96, avatar = DEFAULT_AVATAR }: CharacterAvatarProps) {
  // useId may contain characters that are awkward inside url(#...); keep letters, digits, _ and -.
  const clipId = `avatar-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={`Avatar for ${name}: ${describeAvatar(avatar)}, evolution stage ${stage} of 4`}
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
      <polygon points={FRAME} className="fill-panel" />
      {avatar.kind === 'emblem' ? (
        <EmblemArt id={avatar.id} />
      ) : (
        <>
          <defs>
            <clipPath id={clipId}>
              <polygon points={INNER} />
            </clipPath>
          </defs>
          <image
            href={avatar.dataUrl}
            x="6"
            y="6"
            width="88"
            height="88"
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${clipId})`}
          />
        </>
      )}
      {/* Frame stroke drawn last so it neatly covers the edge of the image or emblem. */}
      <polygon points={FRAME} fill="none" strokeWidth="4" strokeLinejoin="miter" className="stroke-primary" />
      {stage >= 3 && (
        <path
          d="M39 13 L42 3 L45 13 Z M46.5 12 L50 0.5 L53.5 12 Z M55 13 L58 3 L61 13 Z"
          className="fill-accent"
        />
      )}
    </svg>
  )
}
