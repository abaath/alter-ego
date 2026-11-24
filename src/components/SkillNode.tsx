import { CircleCheck, Lock, LockOpen } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import type { Skill, SkillState, SkillStatus } from '../types/game'
import { Crest } from './skillTree/Crest'
import { GemSocket } from './skillTree/GemSocket'
import { SlabGlow } from './skillTree/SlabGlow'
import { FrameLayers } from './ui/Frame'
import type { FrameFill, FrameTone } from './ui/Frame'

const SLAB: Record<SkillStatus, { tone: FrameTone; fill: FrameFill; name: string; status: string; cursor: string }> = {
  locked: { tone: 'ember', fill: 'stone', name: 'text-fg', status: 'text-secondary', cursor: 'cursor-default' },
  available: { tone: 'primary', fill: 'stone', name: 'text-fg', status: 'text-fg', cursor: 'cursor-pointer' },
  unlocked: { tone: 'accent', fill: 'gold', name: 'text-accent', status: 'text-accent', cursor: 'cursor-default' },
}

const STATUS_ICON: Record<SkillStatus, LucideIcon> = {
  locked: Lock,
  available: LockOpen,
  unlocked: CircleCheck,
}

interface SkillNodeProps {
  skill: Skill
  state: SkillState
  onUnlock: () => void
  /** Branch summit (tier 3): larger slab with a crest above the gem. */
  capstone?: boolean
  /** Stagger for the breathing halo; pass the index of the vein leading up to this slab. */
  glowIndex?: number
}

/**
 * Carved stone slab (octagonal two-layer frame) with a gem socket on top, wrapped in a breathing halo
 * (SlabGlow) whose colour and strength follow the state; the icon and status text also carry the state.
 * The <button> itself is not clipped, so its focus outline is always fully visible.
 * Always focusable (aria-disabled, not disabled) so keyboard and screen-reader users can hear why it is locked.
 */
export function SkillNode({ skill, state, onUnlock, capstone = false, glowIndex = 0 }: SkillNodeProps) {
  const Icon = STATUS_ICON[state.status]
  const look = SLAB[state.status]
  const isAvailable = state.status === 'available'
  const statusText =
    state.status === 'locked' ? state.reason : isAvailable ? 'Available: unlock for 1 skill point' : 'Unlocked'
  const spokenStatus = isAvailable ? 'available, press to unlock' : state.status

  return (
    <motion.button
      type="button"
      // No animation on first render; a short "pop" when the status changes to unlocked.
      initial={false}
      animate={state.status === 'unlocked' ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      aria-disabled={!isAvailable}
      aria-label={`${skill.name}, tier ${skill.tier}, ${spokenStatus}${state.reason ? `: ${state.reason}` : ''}`}
      onClick={() => {
        if (isAvailable) onUnlock()
      }}
      className={`group relative isolate block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        capstone ? '[--chamfer:22px] px-5 pb-4 pt-7' : 'chamfer-lg px-4 pb-3 pt-6'
      } ${look.cursor}`}
    >
      <SlabGlow status={state.status} index={glowIndex} />
      <FrameLayers tone={look.tone} fill={look.fill} hoverable={isAvailable} />
      {capstone && (
        <span className="absolute -top-9 left-1/2 -translate-x-1/2">
          <Crest status={state.status} glowIndex={glowIndex} />
        </span>
      )}
      <span className="absolute -top-3.5 left-1/2 -translate-x-1/2">
        <GemSocket status={state.status} glowIndex={glowIndex} />
      </span>
      <span className="flex items-center gap-2">
        <Icon size={capstone ? 18 : 16} aria-hidden="true" className={`shrink-0 ${look.status}`} />
        <span className={`font-display font-semibold ${capstone ? 'text-lg' : ''} ${look.name}`}>{skill.name}</span>
      </span>
      <span className="mt-1 block text-xs text-secondary">{skill.description}</span>
      <span className={`mt-2 block text-xs font-semibold ${look.status}`}>{statusText}</span>
    </motion.button>
  )
}
