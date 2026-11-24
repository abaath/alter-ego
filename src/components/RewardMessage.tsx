interface RewardMessageProps {
  reward: { id: number; text: string } | null
}

/**
 * Screen readers announce changes inside the always-present status region.
 * The inner span is keyed so the fade animation restarts for every new reward.
 */
export function RewardMessage({ reward }: RewardMessageProps) {
  return (
    <div role="status" aria-live="polite" className="min-h-6 text-sm font-semibold text-accent">
      {reward && (
        <span key={reward.id} className="inline-block animate-reward">
          {reward.text}
        </span>
      )}
    </div>
  )
}
