import { applySkillUnlock } from '../game/gameReducer'
import { levelFromXp } from '../game/level'
import { skillPointsAvailable } from '../game/skills'
import { useGame } from '../hooks/useGame'
import { useNotifications } from '../hooks/useNotifications'
import { useToday } from '../hooks/useToday'
import { SkillTree } from './SkillTree'
import { Frame } from './ui/Frame'

export function SkillsScreen() {
  const { state, dispatch } = useGame()
  const { notifyAchievements } = useNotifications()
  const today = useToday()
  const level = levelFromXp(state.character.totalXp)
  const points = skillPointsAvailable(level, state.unlockedSkills.length)

  function handleUnlock(skillId: string) {
    // Same pure rules the reducer uses; tells us which achievements this unlock earns.
    const { achievements } = applySkillUnlock(state, skillId, today)
    dispatch({ type: 'UNLOCK_SKILL', skillId, date: today })
    notifyAchievements(achievements)
  }

  return (
    <div className="space-y-6">
      <Frame as="section" aria-labelledby="skill-points-heading" chamfer="lg" className="p-6">
        <h2 id="skill-points-heading" className="font-display text-lg font-semibold text-primary-text">
          Skill tree
        </h2>
        <p className="mt-2 text-fg">
          Skill points: <span className="font-semibold text-accent">{points}</span>
        </p>
        <p className="mt-1 text-sm text-secondary">
          You earn 1 skill point per level after level 1. Each skill also needs its attribute value and the
          skill before it.
        </p>
      </Frame>
      <SkillTree state={state} onUnlock={handleUnlock} />
    </div>
  )
}
