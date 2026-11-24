// Titles come from the level, so they can never disagree with it.
const TITLES: readonly { minLevel: number; title: string }[] = [
  { minLevel: 20, title: 'Legend' },
  { minLevel: 15, title: 'Master' },
  { minLevel: 10, title: 'Champion' },
  { minLevel: 5, title: 'Adept' },
  { minLevel: 3, title: 'Apprentice' },
  { minLevel: 1, title: 'Novice Seeker' },
]

const FALLBACK_TITLE = 'Novice Seeker'

export function titleForLevel(level: number): string {
  if (!Number.isFinite(level)) {
    return FALLBACK_TITLE
  }
  return TITLES.find((entry) => level >= entry.minLevel)?.title ?? FALLBACK_TITLE
}
