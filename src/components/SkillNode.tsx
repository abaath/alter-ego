import { CircleCheck, Lock, LockOpen } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import type { Skill, SkillState, SkillStatus } from '../types/game'
import { GemSocket } from './skillTree/GemSocket'
import { FrameLayers } from './ui/Frame'
import type { FrameFill, FrameTone } from './ui/Frame'

const SLAB: Record<SkillStatus, { tone: FrameTone; fill: FrameFill; name: string; status: string; cursor: string }> = {
  locked: { tone: 'muted', fill: 'stone', name: 'text-fg', status: 'text-secondary', cursor: 'cursor-default' },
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
}

/**
 * Carved stone slab (octagonal two-layer frame) with a gem socket on top.
 * The <button> itself is not clipped, so its focus outline is always fully visible.
 * Always focusable (aria-disabled, not disabled) so keyboard and screen-reader users can hear why it is locked.
 */
export function SkillNode({ skill, state, onUnlock }: SkillNodeProps) {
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
      className={`group relative isolate chamfer-lg block w-full px-4 pb-3 pt-6 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${look.cursor}`}
    >
      <FrameLayers tone={look.tone} fill={look.fill} hoverable={isAvailable} />
      <span className="absolute -top-3.5 left-1/2 -translate-x-1/2">
        <GemSocket status={state.status} />
      </span>
      <span className="flex items-center gap-2">
        <Icon size={16} aria-hidden="true" className={`shrink-0 ${look.status}`} />
        <span className={`font-display font-semibold ${look.name}`}>{skill.name}</span>
      </span>
      <span className="mt-1 block text-xs text-secondary">{skill.description}</span>
      <span className={`mt-2 block text-xs font-semibold ${look.status}`}>{statusText}</span>
    </motion.button>
  )
}
