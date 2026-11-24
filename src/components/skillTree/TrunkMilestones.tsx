import { evolutionStage } from '../../game/evolution'
import { titleForLevel } from '../../game/titles'
import { MILESTONES, milestoneLabelBox, milestonePoint } from './organicLayout'

/**
 * Milestones mark the levels where the title and avatar stage change (5, 10, 15).
 * The visible markers are aria-hidden; MilestoneSummary gives screen readers the same information once.
 */
export function MilestoneSummary({ level }: { level: number }) {
  const parts = MILESTONES.map(({ level: milestone }) => {
    const reached = level >= milestone ? 'reached' : 'not reached yet'
    return `Level ${milestone}, ${titleForLevel(milestone)}, avatar stage ${evolutionStage(milestone)}, ${reached}.`
  })
  return <p className="sr-only">Trunk milestones: {parts.join(' ')}</p>
}

function Diamond({ x, y, size, reached }: { x: number; y: number; size: number; reached: boolean }) {
  const points = `${x},${y - size} ${x + size},${y} ${x},${y + size} ${x - size},${y}`
  return (
    <polygon
      points={points}
      strokeWidth="2"
      className={
        reached
          ? 'fill-accent stroke-accent [filter:drop-shadow(0_0_6px_var(--color-accent))]'
          : 'fill-panel stroke-secondary/60'
      }
    />
  )
}

/** Markers and two-line labels drawn on the trunk of the wide canvas (inside its SVG). */
export function OrganicMilestones({ level }: { level: number }) {
  return (
    <g aria-hidden="true">
      {MILESTONES.map(({ level: milestone }) => {
        const point = milestonePoint(milestone)
        const label = milestoneLabelBox(milestone)
        const reached = level >= milestone
        const centerX = label.x + label.width / 2
        return (
          <g key={milestone}>
            <Diamond x={point.x} y={point.y} size={11} reached={reached} />
            <text
              x={centerX}
              y={label.y + 16}
              textAnchor="middle"
              className={`font-display text-[18px] font-semibold ${reached ? 'fill-accent' : 'fill-secondary'}`}
            >
              Lv {milestone}
            </text>
            <text
              x={centerX}
              y={label.y + 36}
              textAnchor="middle"
              className={`text-[15px] ${reached ? 'fill-fg' : 'fill-secondary'}`}
            >
              {titleForLevel(milestone)}
            </text>
          </g>
        )
      })}
    </g>
  )
}

/** One marker on the phone layout's trunk strip, with its label beside it. */
export function SpineMilestone({ milestone, level }: { milestone: number; level: number }) {
  const reached = level >= milestone
  return (
    <div aria-hidden="true" className="flex items-center gap-3 py-2">
      <svg viewBox="0 0 28 28" width="28" height="28" className="shrink-0">
        <Diamond x={14} y={14} size={9} reached={reached} />
      </svg>
      <p className="text-xs">
        <span className={`font-display font-semibold ${reached ? 'text-accent' : 'text-secondary'}`}>Lv {milestone}</span>{' '}
        <span className={reached ? 'text-fg' : 'text-secondary'}>· {titleForLevel(milestone)}</span>
      </p>
    </div>
  )
}
