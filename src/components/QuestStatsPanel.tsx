import { CalendarDays, CircleCheck, Flame, Trophy } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { QuestStats } from '../types/character'

interface QuestStatsPanelProps {
  stats: QuestStats
}

interface StatItem {
  label: string
  value: string
  Icon: LucideIcon
}

function days(count: number): string {
  return count === 1 ? '1 day' : `${count} days`
}

export function QuestStatsPanel({ stats }: QuestStatsPanelProps) {
  const items: StatItem[] = [
    { label: 'Quests completed', value: String(stats.totalCompleted), Icon: CircleCheck },
    { label: 'Completed this week', value: String(stats.completedThisWeek), Icon: CalendarDays },
    { label: 'Current streak', value: days(stats.currentStreakDays), Icon: Flame },
    { label: 'Best streak', value: days(stats.bestStreakDays), Icon: Trophy },
  ]

  return (
    <section aria-labelledby="quest-stats-heading" className="rounded-2xl bg-panel p-6">
      <h2 id="quest-stats-heading" className="font-display text-lg font-semibold text-primary">
        Quest statistics
      </h2>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        {items.map(({ label, value, Icon }) => (
          <div key={label} className="rounded-xl border border-primary/20 p-4">
            <Icon size={18} aria-hidden="true" className="text-secondary" />
            <div className="mt-2 flex flex-col-reverse">
              <dt className="text-xs text-secondary">{label}</dt>
              <dd className="text-2xl font-bold text-accent">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  )
}
