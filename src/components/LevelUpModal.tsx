import { Trophy } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useId, useRef } from 'react'
import { AngularButton } from './ui/AngularButton'
import { FrameLayers } from './ui/Frame'

interface LevelUpModalProps {
  level: number
  levelsGained: number
  /** Only set when the title changed with this level-up. */
  newTitle?: string
  evolved?: boolean
  onClose: () => void
}

/**
 * Native <dialog>: showModal() traps focus, Escape closes it, and the
 * "Continue" button closes it through the form's method="dialog".
 * Motion entrance (scale + fade) and a small trophy bounce; MotionConfig turns
 * the movement off for reduced motion.
 */
export function LevelUpModal({ level, levelsGained, newTitle, evolved = false, onClose }: LevelUpModalProps) {
  const id = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby={`${id}-title`}
      // The dialog itself is transparent and unclipped; the angular frame is drawn inside it.
      className="m-auto w-[min(90vw,24rem)] overflow-visible border-0 bg-transparent p-1 text-center text-fg backdrop:bg-bg/80"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="relative isolate chamfer-lg p-8"
      >
        <FrameLayers tone="accent" fill="gold" />
        <motion.div
          initial={{ y: 0 }}
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 0.6, delay: 0.15, ease: 'easeOut' }}
        >
          <Trophy size={40} aria-hidden="true" className="mx-auto text-accent" />
        </motion.div>
        <p className="mt-4 text-xs font-medium uppercase tracking-[0.3em] text-secondary">Level up</p>
        <h2 id={`${id}-title`} className="mt-2 font-display text-3xl font-bold text-accent">
          Level {level}
        </h2>
        <p className="mt-3 text-fg">
          {levelsGained > 1 ? `You gained ${levelsGained} levels!` : 'You reached a new level!'}
        </p>
        {newTitle && (
          <p className="mt-2 text-sm text-secondary">
            New title: <span className="font-semibold text-fg">{newTitle}</span>
          </p>
        )}
        {evolved && <p className="mt-1 text-sm font-semibold text-secondary">Your avatar evolved!</p>}
        <form method="dialog" className="mt-6">
          <AngularButton type="submit" autoFocus className="w-full">
            Continue
          </AngularButton>
        </form>
      </motion.div>
    </dialog>
  )
}
