import type { CSSProperties } from 'react'
import type { SkillStatus } from '../../types/game'

/**
 * Slow staggered "breathing" shared by veins, slab halos, gems and crests, so a ripple seems to
 * climb the tree. Animates opacity only; off for reduced motion.
 */
export function breathe(index: number): { className: string; style: CSSProperties } {
  return {
    className: 'animate-vein-breathe motion-reduce:animate-none',
    style: { animationDelay: `${(index * 0.35).toFixed(2)}s` },
  }
}

/**
 * Outer bloom per state (drop-shadow utilities in index.css, palette tokens only).
 * `slab` sets the halo radius around a slab; `mark` the smaller radius around a gem or crest.
 * Unlocked: gold, strong. Available: violet, medium. Locked: dim lavender ember, faint.
 */
export const GLOW: Record<SkillStatus, { bloom: string; slab: string; mark: string }> = {
  unlocked: { bloom: 'glow-accent', slab: '[--glow-size:10px]', mark: '[--glow-size:6px]' },
  available: { bloom: 'glow-primary', slab: '[--glow-size:6px]', mark: '[--glow-size:4px]' },
  locked: { bloom: 'glow-ember', slab: '[--glow-size:4px]', mark: '[--glow-size:3px]' },
}
