import { motion, useReducedMotion } from 'motion/react'
import { progressPercent } from '../game/progress'

type ProgressTone = 'accent' | 'primary'

const FILL_CLASS: Record<ProgressTone, string> = {
  accent: 'bg-accent',
  primary: 'bg-primary',
}

const SPRING = { type: 'spring', stiffness: 120, damping: 20 } as const
const INSTANT = { duration: 0 } as const

interface ProgressBarProps {
  value: number
  max: number
  label: string
  tone?: ProgressTone
}

export function ProgressBar({ value, max, label, tone = 'primary' }: ProgressBarProps) {
  const percent = progressPercent(value, max)
  // Width is not a transform, so MotionConfig's reducedMotion does not cover it; handle it here.
  const reduceMotion = useReducedMotion()

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      aria-valuetext={`${value} / ${max}`}
      className="h-2 w-full overflow-hidden rounded-full bg-bg"
    >
      <motion.div
        className={`h-full rounded-full ${FILL_CLASS[tone]}`}
        initial={false}
        animate={{ width: `${percent}%` }}
        transition={reduceMotion ? INSTANT : SPRING}
      />
    </div>
  )
}
