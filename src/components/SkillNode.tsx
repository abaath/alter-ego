import { CircleCheck, Lock, LockOpen } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import type { Skill, SkillState, SkillStatus } from '../types/game'

const STATUS_CLASS: Record<SkillStatus, string> = {
  locked: 'border-secondary/30 text-secondary cursor-default',
  available: 'border-primary text-fg hover:bg-primary/10',
  unlocked: 'border-accent bg-accent/10 text-accent cursor-default',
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

/** Always focusable (aria-disabled, not disabled) so keyboard and screen-reader users can hear why it is locked. */
export function SkillNode({ skill, state, onUnlock }: SkillNodeProps) {
  const Icon = STATUS_ICON[state.status]
  const isAvailable = state.status === 'available'
  const statusText =
    state.status === 'locked' ? state.reason : isAvailable ? 'Available: unlock for 1 skill point' : 'Unlocked'
  const spokenStatus = state.status === 'available' ? 'available, press to unlock' : state.status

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
      className={`w-full rounded-xl border p-3 text-left transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${STATUS_CLASS[state.status]}`}
    >
      <span className="flex items-center gap-2">
        <Icon size={16} aria-hidden="true" className="shrink-0" />
        <span className="font-semibold">{skill.name}</span>
        <span className="ml-auto text-xs text-secondary">Tier {skill.tier}</span>
      </span>
      <span className="mt-1 block text-xs text-secondary">{skill.description}</span>
      <span className="mt-2 block text-xs font-semibold">{statusText}</span>
    </motion.button>
  )
}
