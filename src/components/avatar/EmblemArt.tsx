import { getEmblem } from '../../data/emblems'
import type { EmblemTone } from '../../data/emblems'
import type { EmblemId } from '../../types/character'

const TONE_FILL: Record<EmblemTone, string> = {
  secondary: 'fill-secondary',
  primary: 'fill-primary',
  accent: 'fill-accent',
  bg: 'fill-bg',
}

/** The shapes of one built-in emblem, for use inside a 100x100 SVG viewBox. Decorative (aria-hidden). */
export function EmblemArt({ id }: { id: EmblemId }) {
  return (
    <g aria-hidden="true">
      {getEmblem(id).shapes.map((shape, i) => {
        const className = TONE_FILL[shape.tone]
        if (shape.kind === 'circle') return <circle key={i} cx={shape.cx} cy={shape.cy} r={shape.r} className={className} />
        if (shape.kind === 'path') return <path key={i} d={shape.d} className={className} />
        return <polygon key={i} points={shape.points.map(([x, y]) => `${x},${y}`).join(' ')} className={className} />
      })}
    </g>
  )
}
