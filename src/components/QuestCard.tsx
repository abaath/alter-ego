import { ATTRIBUTES } from '../data/attributes'
import { DIFFICULTIES, QUEST_CATEGORIES } from '../data/questOptions'
import { rewardFor } from '../game/rewards'
import type { Difficulty, Quest } from '../types/game'
import { ATTRIBUTE_ICONS } from './attributeIcons'
import { AngularButton } from './ui/AngularButton'
import { Frame } from './ui/Frame'
import type { FrameTone } from './ui/Frame'

export type QuestStatus = 'available' | 'done-today' | 'completed'

const DIFFICULTY_LOOK: Record<Difficulty, { tone: FrameTone; text: string }> = {
  easy: { tone: 'secondary', text: 'text-secondary' },
  medium: { tone: 'secondary', text: 'text-secondary' },
  hard: { tone: 'primary', text: 'text-primary-text' },
  epic: { tone: 'accent', text: 'text-accent' },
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
    <Frame as="li" chamfer="sm" className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Icon size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-semibold text-fg">{quest.title}</h3>
          {quest.description && (
            <p className="mt-1 break-words text-sm text-secondary">{quest.description}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <Frame as="span" tone="secondary" chamfer="sm" className="px-2.5 py-0.5 text-secondary">
              {categoryLabel}
            </Frame>
            <Frame
              as="span"
              tone={DIFFICULTY_LOOK[quest.difficulty].tone}
              chamfer="sm"
              className={`px-2.5 py-0.5 ${DIFFICULTY_LOOK[quest.difficulty].text}`}
            >
              {difficultyLabel}
            </Frame>
          </div>
          <p className="mt-2 text-sm font-semibold text-accent">
            +{reward.xp} XP · +{reward.points} {attributeLabel}
          </p>
        </div>
      </div>
      <AngularButton
        onClick={onComplete}
        disabled={status !== 'available'}
        aria-label={`${buttonText}: ${quest.title}`}
        className="shrink-0"
      >
        {buttonText}
      </AngularButton>
    </Frame>
  )
}
