import type { ComponentProps } from 'react'
import { FrameLayers } from './Frame'
import type { FrameFill, FrameTone } from './Frame'

type Variant = 'primary' | 'quiet'
type Size = 'md' | 'icon'

const LOOK: Record<Variant | 'disabled', { tone: FrameTone; fill: FrameFill; text: string }> = {
  primary: { tone: 'primary', fill: 'primary', text: 'text-bg' },
  quiet: { tone: 'secondary', fill: 'panel', text: 'text-fg' },
  disabled: { tone: 'muted', fill: 'panel', text: 'text-secondary cursor-not-allowed' },
}

const SIZE_CLASS: Record<Size, string> = {
  md: 'chamfer-sm px-4 py-2 text-sm font-semibold',
  icon: 'chamfer-sm p-1.5',
}

/** ComponentProps<'button'> includes `ref`, which React 19 passes through as an ordinary prop. */
interface AngularButtonProps extends ComponentProps<'button'> {
  variant?: Variant
  size?: Size
}

/**
 * Chamfered button. The <button> itself is not clipped, so the focus outline (with offset)
 * is drawn in full around it; only the decorative layers inside are clipped.
 */
export function AngularButton({
  variant = 'primary',
  size = 'md',
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...rest
}: AngularButtonProps) {
  const look = LOOK[disabled ? 'disabled' : variant]
  return (
    <button
      type={type}
      disabled={disabled}
      className={`group relative isolate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${SIZE_CLASS[size]} ${look.text} ${className}`}
      {...rest}
    >
      <FrameLayers tone={look.tone} fill={look.fill} hoverable={!disabled} />
      {children}
    </button>
  )
}
