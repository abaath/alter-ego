import { Info, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { ACHIEVEMENTS } from '../data/achievements'
import type { AchievementId } from '../types/game'
import { ACHIEVEMENT_ICONS } from './achievementIcons'
import { AngularButton } from './ui/AngularButton'
import { FrameLayers } from './ui/Frame'
import type { FrameTone } from './ui/Frame'

const TOAST_MS = 5000
/** Save and storage notices stay a little longer: they explain something the player should know. */
const MESSAGE_TOAST_MS = 8000

export type ToastItem =
  | { key: number; kind: 'achievement'; id: AchievementId }
  | { key: number; kind: 'message'; text: string }

interface AchievementToastsProps {
  toasts: readonly ToastItem[]
  onDismiss: (key: number) => void
}

/** Always-present live region; screen readers announce each toast as it is added. */
export function AchievementToasts({ toasts, onDismiss }: AchievementToastsProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:right-4"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <Toast key={toast.key} toast={toast} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </div>
  )
}

function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (key: number) => void }) {
  const duration = toast.kind === 'message' ? MESSAGE_TOAST_MS : TOAST_MS
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.key), duration)
    return () => clearTimeout(timer)
  }, [toast.key, onDismiss, duration])

  if (toast.kind === 'message') {
    return (
      <ToastFrame tone="secondary" onDismiss={() => onDismiss(toast.key)} dismissLabel="Dismiss notice">
        <Info size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-secondary" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wider text-secondary">Notice</p>
          <p className="text-sm text-fg">{toast.text}</p>
        </div>
      </ToastFrame>
    )
  }

  const title = ACHIEVEMENTS.find((achievement) => achievement.id === toast.id)?.title ?? toast.id
  const Icon = ACHIEVEMENT_ICONS[toast.id]

  return (
    <ToastFrame tone="accent" onDismiss={() => onDismiss(toast.key)} dismissLabel={`Dismiss ${title}`}>
      <Icon size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wider text-secondary">Achievement unlocked</p>
        <p className="font-semibold text-accent">{title}</p>
      </div>
    </ToastFrame>
  )
}

interface ToastFrameProps {
  tone: FrameTone
  onDismiss: () => void
  dismissLabel: string
  children: ReactNode
}

/** Shared animated, chamfered toast shell with a dismiss button. */
function ToastFrame({ tone, onDismiss, dismissLabel, children }: ToastFrameProps) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
      // drop-shadow follows the chamfered layers, unlike box-shadow which would be rectangular.
      className="pointer-events-auto relative isolate chamfer-md flex w-full items-start gap-3 p-4 drop-shadow-lg sm:w-80"
    >
      <FrameLayers tone={tone} fill="panel" />
      {children}
      <AngularButton variant="quiet" size="icon" onClick={onDismiss} aria-label={dismissLabel} className="shrink-0">
        <X size={16} aria-hidden="true" />
      </AngularButton>
    </motion.div>
  )
}
