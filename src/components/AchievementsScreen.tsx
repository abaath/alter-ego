import { ACHIEVEMENTS } from '../data/achievements'
import { useGame } from '../hooks/useGame'
import { ACHIEVEMENT_ICONS } from './achievementIcons'
import { Frame } from './ui/Frame'

export function AchievementsScreen() {
  const { state } = useGame()
  const earnedOn = new Map(state.achievements.map((entry) => [entry.id, entry.date]))

  return (
    <Frame as="section" aria-labelledby="achievements-heading" chamfer="lg" className="p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="achievements-heading" className="font-display text-lg font-semibold text-primary-text">
          Achievements
        </h2>
        <p className="text-sm text-secondary">
          <span className="font-semibold text-accent">{earnedOn.size}</span> / {ACHIEVEMENTS.length} earned
        </p>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS.map((achievement) => {
          const Icon = ACHIEVEMENT_ICONS[achievement.id]
          const date = earnedOn.get(achievement.id)
          const earned = date !== undefined
          return (
            <Frame
              as="li"
              key={achievement.id}
              tone={earned ? 'accent' : 'muted'}
              fill={earned ? 'gold' : 'panel'}
              chamfer="sm"
              className={`flex items-start gap-3 p-4 ${earned ? 'text-accent' : 'text-secondary'}`}
            >
              <Icon size={24} aria-hidden="true" className="mt-0.5 shrink-0" />
              <div className="min-w-0">
                <h3 className={`font-semibold ${earned ? 'text-accent' : 'text-fg'}`}>{achievement.title}</h3>
                <p className="mt-1 text-sm text-secondary">{achievement.description}</p>
                <p className="mt-1 text-xs font-semibold">{earned ? `Earned ${date}` : 'Not earned yet'}</p>
              </div>
            </Frame>
          )
        })}
      </ul>
    </Frame>
  )
}
