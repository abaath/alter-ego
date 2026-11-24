import { Pencil } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { normalizeName } from '../game/name'

interface CharacterNameProps {
  name: string
  onRename: (name: string) => void
}

export function CharacterName({ name, onRename }: CharacterNameProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(name)
  const cancelledRef = useRef(false)
  const returnFocusRef = useRef(false)
  const editButtonRef = useRef<HTMLButtonElement>(null)

  // After a keyboard save or cancel, put focus back on the pencil button.
  useEffect(() => {
    if (!isEditing && returnFocusRef.current) {
      returnFocusRef.current = false
      editButtonRef.current?.focus()
    }
  }, [isEditing])

  function startEditing() {
    setDraft(name)
    cancelledRef.current = false
    returnFocusRef.current = false
    setIsEditing(true)
  }

  // Blur is the single place an edit ends: Enter and Escape both trigger it.
  function finishEditing() {
    if (!cancelledRef.current) {
      onRename(normalizeName(draft, name))
    }
    setIsEditing(false)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      returnFocusRef.current = true
      event.currentTarget.blur()
    } else if (event.key === 'Escape') {
      cancelledRef.current = true
      returnFocusRef.current = true
      event.currentTarget.blur()
    }
  }

  if (isEditing) {
    return (
      <input
        type="text"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={finishEditing}
        autoFocus
        aria-label="Character name"
        className="w-full border border-primary bg-bg px-2 py-1 font-display text-2xl font-bold text-fg bevel focus:outline-2 focus:outline-offset-1 focus:outline-primary"
      />
    )
  }

  return (
    <div className="flex items-center gap-2">
      <h2 className="min-w-0 break-words font-display text-2xl font-bold text-fg">{name}</h2>
      <button
        ref={editButtonRef}
        type="button"
        onClick={startEditing}
        aria-label="Edit character name"
        className="shrink-0 border border-transparent p-1 text-secondary hover:border-secondary/30 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
      >
        <Pencil size={18} aria-hidden="true" />
      </button>
    </div>
  )
}
