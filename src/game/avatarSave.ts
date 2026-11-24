import type { AvatarChoice, SavedUpload } from '../types/character'
import type { GameAction } from './gameReducer'

/**
 * Turns the picker's draft into reducer actions when the player presses Save (Cancel dispatches
 * nothing, so Remove and new uploads only take effect on Save):
 *  1. CLEAR_UPLOAD if the saved image was removed.
 *  2. SET_AVATAR with the new upload if a different image was uploaded but another avatar was
 *     chosen, so the new image is still kept as "Your image".
 *  3. SET_AVATAR with the chosen avatar (an upload here also becomes the saved image).
 */
export function planAvatarSave(
  previous: SavedUpload | null,
  next: SavedUpload | null,
  avatar: AvatarChoice,
): GameAction[] {
  const actions: GameAction[] = []
  if (previous && !next) actions.push({ type: 'CLEAR_UPLOAD' })
  const newImage = next && next.dataUrl !== previous?.dataUrl
  const choosingThatImage = avatar.kind === 'upload' && avatar.dataUrl === next?.dataUrl
  if (newImage && !choosingThatImage) {
    actions.push({ type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: next.dataUrl } })
  }
  actions.push({ type: 'SET_AVATAR', avatar })
  return actions
}
