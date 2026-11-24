import type { HTMLAttributes } from 'react'

export type FrameTone = 'muted' | 'ember' | 'secondary' | 'primary' | 'accent'
export type FrameFill = 'panel' | 'bg' | 'stone' | 'gold' | 'primary'
export type FrameChamfer = 'none' | 'sm' | 'md' | 'lg'

const TONE_CLASS: Record<FrameTone, string> = {
  muted: 'bg-secondary/25',
  /** Locked skill rim: same lavender intensity as a locked vein. */
  ember: 'bg-secondary/40',
  secondary: 'bg-secondary/60',
  primary: 'bg-primary',
  accent: 'bg-accent',
}

const FILL_CLASS: Record<FrameFill, string> = {
  panel: 'surface-panel',
  bg: 'surface-bg',
  stone: 'surface-stone',
  gold: 'surface-gold',
  primary: 'surface-primary',
}

const CHAMFER_CLASS: Record<FrameChamfer, string> = {
  none: 'chamfer-none',
  sm: 'chamfer-sm',
  md: 'chamfer-md',
  lg: 'chamfer-lg',
}

interface FrameLayersProps {
  tone: FrameTone
  fill: FrameFill
  /** Adds a hover tint layer; the parent needs the `group` class. */
  hoverable?: boolean
}

/**
 * The two clipped layers of an angular frame. The parent must be `relative isolate` and set a
 * chamfer-* class. The parent itself is never clipped, so its focus outline always shows in full.
 */
export function FrameLayers({ tone, fill, hoverable = false }: FrameLayersProps) {
  return (
    <>
      <span aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 frame-clip ${TONE_CLASS[tone]}`} />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-px -z-10 frame-clip-inner bevel ${FILL_CLASS[fill]}`}
      />
      {hoverable && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-px -z-10 frame-clip-inner transition-colors group-hover:bg-fg/10"
        />
      )}
    </>
  )
}

type FrameElement = 'div' | 'section' | 'li' | 'span' | 'article'

interface FrameProps extends HTMLAttributes<HTMLElement> {
  as?: FrameElement
  tone?: FrameTone
  fill?: FrameFill
  chamfer?: FrameChamfer
}

/** A non-interactive angular container: chamfered corners and a thin bevelled rim. */
export function Frame({
  as: Component = 'div',
  tone = 'muted',
  fill = 'panel',
  chamfer = 'md',
  className = '',
  children,
  ...rest
}: FrameProps) {
  return (
    <Component className={`relative isolate ${CHAMFER_CLASS[chamfer]} ${className}`} {...rest}>
      <FrameLayers tone={tone} fill={fill} />
      {children}
    </Component>
  )
}
