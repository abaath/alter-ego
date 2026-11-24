import { XP_PER_LEVEL, levelFromXp, xpIntoLevel } from '../game/level'
import type { Character } from '../types/character'
import { CharacterAvatar } from './CharacterAvatar'
import { CharacterName } from './CharacterName'
import { ProgressBar } from './ProgressBar'

interface CharacterCardProps {
  character: Character
  onRename: (name: string) => void
}

export function CharacterCard({ character, onRename }: CharacterCardProps) {
  const level = levelFromXp(character.totalXp)
  const xpInLevel = xpIntoLevel(character.totalXp)

  return (
    <section aria-label="Character" className="rounded-2xl bg-panel p-6">
      <div className="flex items-center gap-4">
        <CharacterAvatar name={character.name} />
        <div className="min-w-0 flex-1">
          <CharacterName name={character.name} onRename={onRename} />
          <p className="text-sm text-secondary">{character.title}</p>
          <span className="mt-2 inline-block rounded-full border border-accent px-3 py-0.5 text-sm font-semibold text-accent">
            Level {level}
          </span>
        </div>
      </div>

      <div className="mt-6">
        <div className="mb-2 flex items-baseline justify-between text-sm">
          <span className="text-fg">Level progress</span>
          <span className="font-semibold text-accent">
            {xpInLevel} / {XP_PER_LEVEL} XP
          </span>
        </div>
        <ProgressBar value={xpInLevel} max={XP_PER_LEVEL} label="Level progress" tone="accent" />
        <p className="mt-2 text-xs text-secondary">
          {character.totalXp.toLocaleString('en-US')} total XP
        </p>
      </div>
    </section>
  )
}
