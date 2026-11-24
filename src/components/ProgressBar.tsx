import { progressPercent } from '../game/progress'

type ProgressTone = 'accent' | 'primary'

const FILL_CLASS: Record<ProgressTone, string> = {
  accent: 'bg-accent',
  primary: 'bg-primary',
}

interface ProgressBarProps {
  value: number
  max: number
  label: string
  tone?: ProgressTone
}

export function ProgressBar({ value, max, label, tone = 'primary' }: ProgressBarProps) {
  const percent = progressPercent(value, max)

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
      <div
        className={`h-full rounded-full ${FILL_CLASS[tone]} transition-[width] duration-500 motion-reduce:transition-none`}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
