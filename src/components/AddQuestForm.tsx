import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { ATTRIBUTES } from '../data/attributes'
import { DIFFICULTIES, QUEST_CATEGORIES, QUEST_KINDS } from '../data/questOptions'
import { MAX_QUEST_DESCRIPTION_LENGTH, MAX_QUEST_TITLE_LENGTH, normalizeQuestTitle } from '../game/quests'
import { rewardFor } from '../game/rewards'
import type { AttributeKey } from '../types/character'
import type { Difficulty, Quest, QuestCategory, QuestKind } from '../types/game'

interface AddQuestFormProps {
  onAdd: (quest: Quest) => void
}

const FIELD_CLASS =
  'mt-1 w-full rounded-md border border-primary/30 bg-bg px-3 py-2 text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary'
const LABEL_CLASS = 'block text-sm font-semibold text-fg'

export function AddQuestForm({ onAdd }: AddQuestFormProps) {
  const id = useId()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<QuestCategory>('fitness')
  const [attribute, setAttribute] = useState<AttributeKey>('strength')
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [kind, setKind] = useState<QuestKind>('daily')
  const [error, setError] = useState('')

  const reward = rewardFor(difficulty)
  const attributeLabel = ATTRIBUTES.find((item) => item.key === attribute)?.label

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (normalizeQuestTitle(title) === '') {
      setError('Please enter a quest title.')
      return
    }
    onAdd({ id: crypto.randomUUID(), title, description, category, attribute, difficulty, kind })
    setTitle('')
    setDescription('')
    setError('')
  }

  return (
    <section aria-labelledby={`${id}-heading`} className="rounded-2xl bg-panel p-6">
      <h2 id={`${id}-heading`} className="font-display text-lg font-semibold text-primary">
        New quest
      </h2>
      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div>
          <label htmlFor={`${id}-title`} className={LABEL_CLASS}>
            Title
          </label>
          <input
            id={`${id}-title`}
            type="text"
            value={title}
            maxLength={MAX_QUEST_TITLE_LENGTH}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={error !== ''}
            aria-describedby={error ? `${id}-error` : undefined}
            className={FIELD_CLASS}
          />
          {error && (
            <p id={`${id}-error`} className="mt-1 text-sm text-accent">
              {error}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${id}-description`} className={LABEL_CLASS}>
            Description <span className="font-normal text-secondary">(optional)</span>
          </label>
          <textarea
            id={`${id}-description`}
            value={description}
            maxLength={MAX_QUEST_DESCRIPTION_LENGTH}
            rows={2}
            onChange={(event) => setDescription(event.target.value)}
            className={FIELD_CLASS}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-category`} className={LABEL_CLASS}>
              Category
            </label>
            <select
              id={`${id}-category`}
              value={category}
              onChange={(event) => setCategory(event.target.value as QuestCategory)}
              className={FIELD_CLASS}
            >
              {QUEST_CATEGORIES.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${id}-attribute`} className={LABEL_CLASS}>
              Attribute
            </label>
            <select
              id={`${id}-attribute`}
              value={attribute}
              onChange={(event) => setAttribute(event.target.value as AttributeKey)}
              className={FIELD_CLASS}
            >
              {ATTRIBUTES.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${id}-difficulty`} className={LABEL_CLASS}>
              Difficulty
            </label>
            <select
              id={`${id}-difficulty`}
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value as Difficulty)}
              className={FIELD_CLASS}
            >
              {DIFFICULTIES.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${id}-kind`} className={LABEL_CLASS}>
              Repeats
            </label>
            <select
              id={`${id}-kind`}
              value={kind}
              onChange={(event) => setKind(event.target.value as QuestKind)}
              className={FIELD_CLASS}
            >
              {QUEST_KINDS.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="text-sm text-secondary">
          Reward:{' '}
          <span className="font-semibold text-accent">
            +{reward.xp} XP · +{reward.points} {attributeLabel}
          </span>
        </p>

        <button
          type="submit"
          className="w-full rounded-lg border border-primary bg-primary px-4 py-2 font-semibold text-bg hover:bg-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Add quest
        </button>
      </form>
    </section>
  )
}
