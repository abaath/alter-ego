import { ATTRIBUTES } from '../data/attributes'
import { DIFFICULTIES, QUEST_CATEGORIES } from '../data/questOptions'
import { rewardFor } from '../game/rewards'
import type { Difficulty, Quest } from '../types/game'
import { ATTRIBUTE_ICONS } from './attributeIcons'

export type QuestStatus = 'available' | 'done-today' | 'completed'

const DIFFICULTY_CLASS: Record<Difficulty, string> = {
  easy: 'border-secondary/40 text-secondary',
  medium: 'border-secondary/40 text-secondary',
  hard: 'border-primary text-primary',
  epic: 'border-accent text-accent',
}

const BUTTON_TEXT: Record<QuestStatus, string> = {
  available: 'Complete',
  'done-today': 'Done today',
  completed: 'Completed',
}

interface QuestCardProps {
  quest: Quest
  status: QuestStatus
  onComplete: () => void
}

export function QuestCard({ quest, status, onComplete }: QuestCardProps) {
  const Icon = ATTRIBUTE_ICONS[quest.attribute]
  const reward = rewardFor(quest.difficulty)
  const attributeLabel = ATTRIBUTES.find((item) => item.key === quest.attribute)?.label
  const categoryLabel = QUEST_CATEGORIES.find((item) => item.key === quest.category)?.label
  const difficultyLabel = DIFFICULTIES.find((item) => item.key === quest.difficulty)?.label
  const buttonText = BUTTON_TEXT[status]

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-primary/20 p-4 sm:flex-row sm:items-start">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Icon size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-semibold text-fg">{quest.title}</h3>
          {quest.description && (
            <p className="mt-1 break-words text-sm text-secondary">{quest.description}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full border border-secondary/40 px-2 py-0.5 text-secondary">
              {categoryLabel}
            </span>
            <span className={`rounded-full border px-2 py-0.5 ${DIFFICULTY_CLASS[quest.difficulty]}`}>
              {difficultyLabel}
            </span>
          </div>
          <p className="mt-2 text-sm font-semibold text-accent">
            +{reward.xp} XP · +{reward.points} {attributeLabel}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onComplete}
        disabled={status !== 'available'}
        aria-label={`${buttonText}: ${quest.title}`}
        className="shrink-0 rounded-lg border border-primary bg-primary px-4 py-2 text-sm font-semibold text-bg hover:bg-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:border-secondary/40 disabled:bg-transparent disabled:text-secondary"
      >
        {buttonText}
      </button>
    </li>
  )
}
