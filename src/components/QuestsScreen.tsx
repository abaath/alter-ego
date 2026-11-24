import { useEffect, useState } from 'react'
import { ATTRIBUTES } from '../data/attributes'
import { evolutionStage } from '../game/evolution'
import { applyCompletion } from '../game/gameReducer'
import { levelFromXp } from '../game/level'
import { canComplete } from '../game/quests'
import { formatReward } from '../game/rewards'
import { titleForLevel } from '../game/titles'
import { useGame } from '../hooks/useGame'
import { useNotifications } from '../hooks/useNotifications'
import { useToday } from '../hooks/useToday'
import type { Quest } from '../types/game'
import { AddQuestForm } from './AddQuestForm'
import { LevelUpModal } from './LevelUpModal'
import { QuestCard } from './QuestCard'
import type { QuestStatus } from './QuestCard'
import { RewardMessage } from './RewardMessage'
import { Frame } from './ui/Frame'

const REWARD_MESSAGE_MS = 4000

export function QuestsScreen() {
  const { state, dispatch } = useGame()
  const { notifyAchievements } = useNotifications()
  const today = useToday()
  const [reward, setReward] = useState<{ id: number; text: string } | null>(null)
  const [levelUp, setLevelUp] = useState<{
    level: number
    gained: number
    newTitle?: string
    evolved: boolean
  } | null>(null)

  useEffect(() => {
    if (reward === null) return
    const timer = setTimeout(() => setReward(null), REWARD_MESSAGE_MS)
    return () => clearTimeout(timer)
  }, [reward])

  function statusOf(quest: Quest): QuestStatus {
    if (canComplete(quest, state.log, today)) return 'available'
    return quest.kind === 'daily' ? 'done-today' : 'completed'
  }

  function handleComplete(quest: Quest) {
    // Same pure rules the reducer uses; tells us what was earned without repeating the logic.
    const { result, achievements } = applyCompletion(state, quest.id, today)
    dispatch({ type: 'COMPLETE_QUEST', questId: quest.id, date: today })
    notifyAchievements(achievements)
    if (result === null) return

    const attributeLabel = ATTRIBUTES.find((item) => item.key === result.attribute)?.label ?? ''
    const text = formatReward(result.xp, result.points, attributeLabel)
    setReward((previous) => ({ id: (previous?.id ?? 0) + 1, text }))
    if (result.levelsGained > 0) {
      const oldLevel = levelFromXp(state.character.totalXp)
      const oldTitle = titleForLevel(oldLevel)
      const newTitle = titleForLevel(result.newLevel)
      setLevelUp({
        level: result.newLevel,
        gained: result.levelsGained,
        newTitle: newTitle !== oldTitle ? newTitle : undefined,
        evolved: evolutionStage(oldLevel) !== evolutionStage(result.newLevel),
      })
    }
  }

  const sections = [
    { id: 'daily-quests', title: 'Daily quests', quests: state.quests.filter((q) => q.kind === 'daily') },
    { id: 'one-time-quests', title: 'One-time quests', quests: state.quests.filter((q) => q.kind === 'one-time') },
  ]

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <RewardMessage reward={reward} />
        {sections.map((section) => (
          <Frame
            as="section"
            key={section.id}
            aria-labelledby={`${section.id}-heading`}
            chamfer="lg"
            className="p-6"
          >
            <h2 id={`${section.id}-heading`} className="font-display text-lg font-semibold text-primary-text">
              {section.title}
            </h2>
            {section.quests.length === 0 ? (
              <p className="mt-4 text-sm text-secondary">No quests yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {section.quests.map((quest) => (
                  <QuestCard
                    key={quest.id}
                    quest={quest}
                    status={statusOf(quest)}
                    onComplete={() => handleComplete(quest)}
                  />
                ))}
              </ul>
            )}
          </Frame>
        ))}
      </div>
      <AddQuestForm onAdd={(quest) => dispatch({ type: 'ADD_QUEST', quest })} />
      {levelUp && (
        <LevelUpModal
          level={levelUp.level}
          levelsGained={levelUp.gained}
          newTitle={levelUp.newTitle}
          evolved={levelUp.evolved}
          onClose={() => setLevelUp(null)}
        />
      )}
    </div>
  )
}
