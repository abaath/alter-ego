import { Check, ImageUp, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import { EMBLEMS } from '../../data/emblems'
import { DEFAULT_AVATAR, MAX_AVATAR_DESCRIPTION_LENGTH } from '../../game/avatar'
import type { EvolutionStage } from '../../game/evolution'
import type { AvatarChoice, SavedUpload } from '../../types/character'
import { processAvatarFile } from '../../utils/imageUpload'
import { CharacterAvatar } from '../CharacterAvatar'
import { AngularButton } from '../ui/AngularButton'
import { FrameLayers } from '../ui/Frame'
import { EmblemArt } from './EmblemArt'

interface AvatarPickerProps {
  name: string
  stage: EvolutionStage
  /** The avatar in use now (already resolved). */
  current: AvatarChoice
  /** The player's kept image (already revalidated), shown as the "Your image" tile. */
  savedUpload: SavedUpload | null
  /** Save: the chosen avatar and the image to keep (null if it was removed). */
  onSave: (choice: { avatar: AvatarChoice; savedUpload: SavedUpload | null }) => void
  /** Called whenever the dialog closes (Save, Cancel or Escape). */
  onClose: () => void
}

const FOCUS_RING =
  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary'

/**
 * Native <dialog> (showModal traps focus; Escape closes and discards). Emblems and "Your image"
 * are real radio inputs, so arrow keys move between them; each tile shows a gold rim and a check
 * when selected (not colour alone). The live preview wraps the choice in the current evolution frames.
 * Uploading and "Remove image" only change the draft; nothing is kept or deleted until Save.
 */
export function AvatarPicker({ name, stage, current, savedUpload, onSave, onClose }: AvatarPickerProps) {
  const id = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState<AvatarChoice>(current)
  const [upload, setUpload] = useState<string | null>(
    savedUpload?.dataUrl ?? (current.kind === 'upload' ? current.dataUrl : null),
  )
  const [description, setDescription] = useState(
    (current.kind === 'upload' ? current.description : savedUpload?.description) ?? '',
  )
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
      // Start on the selected tile so the arrow keys move from the current choice.
      dialog.querySelector<HTMLInputElement>('input[type="radio"]:checked')?.focus()
    }
  }, [])

  const chosen: AvatarChoice =
    draft.kind === 'upload' ? { kind: 'upload', dataUrl: draft.dataUrl, description: description.trim() || undefined } : draft

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so choosing the same file again still triggers a change
    if (!file) return
    setError(null)
    setNotice('')
    setProcessing(true)
    const result = await processAvatarFile(file)
    setProcessing(false)
    if (result.ok) {
      setUpload(result.dataUrl)
      setDescription('')
      setDraft({ kind: 'upload', dataUrl: result.dataUrl })
    } else {
      setError(result.reason)
    }
  }

  function choose(next: AvatarChoice) {
    setError(null)
    setDraft(next)
  }

  function removeImage() {
    setUpload(null)
    setDescription('')
    setError(null)
    if (draft.kind === 'upload') setDraft(DEFAULT_AVATAR)
    setNotice('Image removed. It will be deleted from this device when you save.')
    // The Remove button disappears, so move focus to the upload control instead of losing it.
    fileInputRef.current?.focus()
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby={`${id}-title`}
      className="m-auto w-[min(calc(100vw-2rem),28rem)] overflow-visible border-0 bg-transparent p-1 text-fg backdrop:bg-bg/80"
    >
      <div className="relative isolate chamfer-lg">
        <FrameLayers tone="primary" fill="panel" />
        <div className="max-h-[calc(100dvh-3rem)] overflow-y-auto p-5">
          <h2 id={`${id}-title`} className="text-center font-display text-xl font-semibold">
            Choose your avatar
          </h2>
          <div className="mt-4 flex justify-center">
            <CharacterAvatar name={name} stage={stage} avatar={chosen} />
          </div>

          <fieldset className="mt-5">
            <legend className="mb-3 text-sm font-semibold text-fg">Emblems</legend>
            <div className="grid grid-cols-3 gap-3">
              {EMBLEMS.map((emblem) => (
                <Tile
                  key={emblem.id}
                  group={`${id}-avatar`}
                  label={emblem.name}
                  checked={draft.kind === 'emblem' && draft.id === emblem.id}
                  onSelect={() => choose({ kind: 'emblem', id: emblem.id })}
                >
                  <svg viewBox="0 0 100 100" width="56" height="56" aria-hidden="true" className="mx-auto block">
                    <polygon points="30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30" className="fill-bg" />
                    <EmblemArt id={emblem.id} />
                  </svg>
                </Tile>
              ))}
              {upload && (
                <Tile
                  group={`${id}-avatar`}
                  label="Your image"
                  checked={draft.kind === 'upload'}
                  onSelect={() => choose({ kind: 'upload', dataUrl: upload })}
                >
                  <span className="relative chamfer-sm mx-auto block h-14 w-14">
                    <img src={upload} alt="" className="frame-clip h-full w-full object-cover" />
                  </span>
                </Tile>
              )}
            </div>
          </fieldset>

          <div className="mt-5">
            <h3 className="text-sm font-semibold text-fg">Your image</h3>
            <p className="mt-1 text-xs text-secondary">
              Your image stays on this device. Remove image deletes it from this device when you save.
            </p>
            <p className="text-xs text-secondary">PNG, JPEG or WebP, up to 5 MB. It is cropped to a square.</p>
            <div className="mt-3 flex flex-wrap gap-2">
            <label
              className={`group relative isolate chamfer-sm inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-sm font-semibold text-fg ${FOCUS_RING}`}
            >
              <FrameLayers tone="secondary" fill="panel" hoverable />
              <ImageUp size={16} aria-hidden="true" />
              {upload ? 'Upload a different image' : 'Upload an image'}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFile}
                disabled={processing}
                className="sr-only"
              />
            </label>
            {upload && (
              <AngularButton variant="quiet" onClick={removeImage} disabled={processing}>
                <span className="flex items-center gap-2">
                  <Trash2 size={16} aria-hidden="true" />
                  Remove image
                </span>
              </AngularButton>
            )}
            </div>
            <p role="status" className="mt-2 min-h-5 text-xs text-secondary">
              {processing ? 'Processing your image…' : notice}
            </p>
            {error && (
              <p role="alert" className="text-sm font-semibold text-fg">
                {error}
              </p>
            )}
            {draft.kind === 'upload' && (
              <div className="mt-3">
                <label htmlFor={`${id}-description`} className="block text-xs font-semibold text-fg">
                  Describe your image (optional)
                </label>
                <input
                  id={`${id}-description`}
                  type="text"
                  value={description}
                  maxLength={MAX_AVATAR_DESCRIPTION_LENGTH}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="For screen readers, e.g. me on a mountain trail"
                  className="mt-1 w-full border border-secondary/40 bg-bg px-3 py-2 text-sm text-fg placeholder:text-secondary/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                />
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AngularButton variant="quiet" onClick={() => dialogRef.current?.close()}>
              Cancel
            </AngularButton>
            <AngularButton
              disabled={processing}
              onClick={() => {
                onSave({
                  avatar: chosen,
                  savedUpload: upload ? { dataUrl: upload, description: description.trim() || undefined } : null,
                })
                dialogRef.current?.close()
              }}
            >
              Save
            </AngularButton>
          </div>
        </div>
      </div>
    </dialog>
  )
}

interface TileProps {
  group: string
  label: string
  checked: boolean
  onSelect: () => void
  children: ReactNode
}

/** One radio tile: hidden native radio inside a chamfered label; the focus ring goes on the unclipped label. */
function Tile({ group, label, checked, onSelect, children }: TileProps) {
  return (
    <label
      className={`group relative isolate chamfer-md block cursor-pointer px-1 pb-2 pt-3 text-center ${FOCUS_RING}`}
    >
      <FrameLayers tone={checked ? 'accent' : 'muted'} fill={checked ? 'gold' : 'panel'} hoverable={!checked} />
      <input type="radio" name={group} checked={checked} onChange={onSelect} className="sr-only" />
      {checked && <Check size={14} aria-hidden="true" className="absolute right-2 top-2 text-accent" />}
      {children}
      <span className={`mt-1 block text-xs font-semibold ${checked ? 'text-accent' : 'text-fg'}`}>{label}</span>
    </label>
  )
}
