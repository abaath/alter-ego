import { Trophy } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'

interface LevelUpModalProps {
  level: number
  levelsGained: number
  onClose: () => void
}

/**
 * Native <dialog>: showModal() traps focus, Escape closes it, and the
 * "Continue" button closes it through the form's method="dialog".
 * CSS animation only (animate-level-up), switched off for reduced motion.
 */
export function LevelUpModal({ level, levelsGained, onClose }: LevelUpModalProps) {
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
      className="m-auto w-[min(90vw,24rem)] animate-level-up rounded-2xl border border-accent bg-panel p-8 text-center text-fg backdrop:bg-bg/80 motion-reduce:animate-none"
    >
      <Trophy size={40} aria-hidden="true" className="mx-auto text-accent" />
      <p className="mt-4 text-xs font-medium uppercase tracking-[0.3em] text-secondary">Level up</p>
      <h2 id={`${id}-title`} className="mt-2 font-display text-3xl font-bold text-accent">
        Level {level}
      </h2>
      <p className="mt-3 text-fg">
        {levelsGained > 1 ? `You gained ${levelsGained} levels!` : 'You reached a new level!'}
      </p>
      <form method="dialog" className="mt-6">
        <button
          type="submit"
          autoFocus
          className="w-full rounded-lg border border-primary bg-primary px-4 py-2 font-semibold text-bg hover:bg-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Continue
        </button>
      </form>
    </dialog>
  )
}
