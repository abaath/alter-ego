import { ImageUp } from 'lucide-react'
import { useRef, useState } from 'react'
import { resolveAvatar, resolveSavedUpload } from '../game/avatar'
import { evolutionStage } from '../game/evolution'
import { XP_PER_LEVEL, levelFromXp, xpIntoLevel } from '../game/level'
import { titleForLevel } from '../game/titles'
import type { AvatarChoice, Character, SavedUpload } from '../types/character'
import { AvatarPicker } from './avatar/AvatarPicker'
import { CharacterAvatar } from './CharacterAvatar'
import { CharacterName } from './CharacterName'
import { ProgressBar } from './ProgressBar'
import { AngularButton } from './ui/AngularButton'
import { Frame } from './ui/Frame'

interface CharacterCardProps {
  character: Character
  skillNames: readonly string[]
  onRename: (name: string) => void
  onSaveAvatar: (choice: { avatar: AvatarChoice; savedUpload: SavedUpload | null }) => void
}

export function CharacterCard({ character, skillNames, onRename, onSaveAvatar }: CharacterCardProps) {
  const level = levelFromXp(character.totalXp)
  const xpInLevel = xpIntoLevel(character.totalXp)
  const stage = evolutionStage(level)
  const avatar = resolveAvatar(character)
  const [pickerOpen, setPickerOpen] = useState(false)
  const changeButtonRef = useRef<HTMLButtonElement>(null)

  return (
    <Frame as="section" aria-label="Character" chamfer="lg" className="p-6">
      <div className="flex items-center gap-4">
        <CharacterAvatar name={character.name} stage={stage} avatar={avatar} />
        <div className="min-w-0 flex-1">
          <CharacterName name={character.name} onRename={onRename} />
          <p className="text-sm text-secondary">{titleForLevel(level)}</p>
          <Frame
            as="span"
            tone="accent"
            fill="gold"
            chamfer="sm"
            className="mt-2 inline-block px-3 py-0.5 text-sm font-semibold text-accent"
          >
            Level {level}
          </Frame>
        </div>
      </div>

      <AngularButton ref={changeButtonRef} variant="quiet" className="mt-4" onClick={() => setPickerOpen(true)}>
        <span className="flex items-center gap-2">
          <ImageUp size={16} aria-hidden="true" />
          Change avatar
        </span>
      </AngularButton>
      {pickerOpen && (
        <AvatarPicker
          name={character.name}
          stage={stage}
          current={avatar}
          savedUpload={resolveSavedUpload(character)}
          onSave={onSaveAvatar}
          onClose={() => {
            setPickerOpen(false)
            // Browsers usually restore focus themselves; this makes sure it lands back on the button.
            changeButtonRef.current?.focus()
          }}
        />
      )}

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

      <div className="mt-6">
        <h3 className="text-sm font-semibold text-fg">Skills</h3>
        {skillNames.length === 0 ? (
          <p className="mt-1 text-xs text-secondary">No skills unlocked yet.</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-2">
            {skillNames.map((skillName) => (
              <Frame
                as="li"
                key={skillName}
                tone="accent"
                fill="gold"
                chamfer="sm"
                className="px-2.5 py-0.5 text-xs font-semibold text-accent"
              >
                {skillName}
              </Frame>
            ))}
          </ul>
        )}
      </div>
    </Frame>
  )
}
