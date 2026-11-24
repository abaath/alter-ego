const SIZE = { xs: 48, sm: 72, lg: 128 } as const

/** Decorative angular start gate at the root of the skill tree (aria-hidden). */
export function StartGate({ size = 'lg' }: { size?: keyof typeof SIZE }) {
  return (
    <svg viewBox="0 0 120 52" width={SIZE[size]} aria-hidden="true" className="block">
      <polygon
        points="8,52 8,20 28,6 92,6 112,20 112,52 86,52 86,26 34,26 34,52"
        strokeWidth="1.5"
        className="fill-panel stroke-secondary/50"
      />
      <polygon points="34,52 34,26 86,26 86,52" className="fill-bg" />
      <polygon points="60,0 66,6 60,12 54,6" className="fill-accent" />
      <text
        x="60"
        y="20"
        textAnchor="middle"
        className="fill-secondary font-display text-[8px] font-semibold tracking-[0.3em]"
      >
        START
      </text>
    </svg>
  )
}
