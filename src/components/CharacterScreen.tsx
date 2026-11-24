import { resolveSavedUpload } from '../game/avatar'
import { planAvatarSave } from '../game/avatarSave'
import { getSkill } from '../game/skills'
import { computeQuestStats } from '../game/stats'
import { useGame } from '../hooks/useGame'
import { useToday } from '../hooks/useToday'
import { AttributesPanel } from './AttributesPanel'
import { CharacterCard } from './CharacterCard'
import { QuestStatsPanel } from './QuestStatsPanel'

export function CharacterScreen() {
  const { state, dispatch } = useGame()
  const today = useToday()
  const stats = computeQuestStats(state.log, today)
  const skillNames = state.unlockedSkills.flatMap((entry) => getSkill(entry.id)?.name ?? [])

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <CharacterCard
          character={state.character}
          skillNames={skillNames}
          onRename={(name) => dispatch({ type: 'RENAME_CHARACTER', name })}
          onSaveAvatar={({ avatar, savedUpload }) =>
            planAvatarSave(resolveSavedUpload(state.character), savedUpload, avatar).forEach(dispatch)
          }
        />
        <QuestStatsPanel stats={stats} />
      </div>
      <AttributesPanel values={state.character.attributes} />
    </div>
  )
}
