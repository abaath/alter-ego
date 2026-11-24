import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { resolveAvatar, resolveSavedUpload } from '../game/avatar'
import type { AvatarLoadResult } from '../game/avatarSaveFormat'
import { gameReducer } from '../game/gameReducer'
import type { GameLoadResult } from '../game/saveFormat'
import { useNotifications } from '../hooks/useNotifications'
import type { GameState } from '../types/game'
import { startSaveLifecycle } from '../utils/saveLifecycle'
import type { SaveLifecycle } from '../utils/saveLifecycle'
import { createSaveSession } from '../utils/storage'
import { GameContext } from './gameContext'

interface GameProviderProps {
  children: ReactNode
}

const OTHER_TAB_NOTICE = 'Updated with progress from another tab.'

/** The loaded game with the separately saved avatar merged back into the character. */
function initialState({ game, avatar }: { game: GameLoadResult; avatar: AvatarLoadResult }): GameState {
  const character = { ...game.state.character }
  if (avatar.status !== 'fresh') character.avatar = avatar.avatar
  if (avatar.savedUpload) character.savedUpload = avatar.savedUpload
  return { ...game.state, character }
}

/**
 * Loads before the first paint (no flash of the starter state), then saves:
 *  - the game 500 ms after the last change, and at once when the page is hidden or closed;
 *  - the avatar straight away, only when it changes (big image strings are not rewritten per quest).
 * A newer save from another tab is adopted (revision sync) without being written back.
 * Never touches LocalStorage itself: everything goes through src/utils/storage.ts.
 */
export function GameProvider({ children }: GameProviderProps) {
  const { notify } = useNotifications()
  const [session] = useState(() => createSaveSession())
  const [boot] = useState(() => ({ game: session.loadGame(), avatar: session.loadAvatar() }))
  const [state, dispatch] = useReducer(gameReducer, boot, initialState)

  // Latest state, read only inside effects (never during render).
  const stateRef = useRef(state)
  // The save lifecycle for the current mount; created and cleared by the effect below.
  const saverRef = useRef<SaveLifecycle<GameState> | null>(null)

  // Load notices, shown once (the ref survives React's development double-run of effects).
  const loadNoticeShown = useRef(false)
  useEffect(() => {
    if (loadNoticeShown.current) return
    loadNoticeShown.current = true
    if (boot.game.notice) notify(boot.game.notice)
  }, [boot, notify])

  // Game saving: 500 ms after the last change, and at once when the page is hidden or closed
  // (phones may kill background tabs without warning). Declared before the "state changed" effect
  // so the lifecycle exists when that effect runs. Cleanup removes the listeners, writes any
  // pending change and clears the ref. A remount starts from the current state, so StrictMode's
  // mount, unmount, remount neither duplicates nor loses a write.
  useEffect(() => {
    const lifecycle = startSaveLifecycle<GameState>({
      initialState: stateRef.current,
      save: (latest) => {
        const outcome = session.saveGame(latest)
        if (outcome.notice) notify(outcome.notice)
      },
      windowTarget: window,
      documentTarget: document,
      isHidden: () => document.visibilityState === 'hidden',
    })
    saverRef.current = lifecycle
    return () => {
      lifecycle.stop()
      saverRef.current = null
    }
  }, [session, notify])

  // State changed: schedule a save (the lifecycle ignores the state it already handled).
  useEffect(() => {
    stateRef.current = state
    saverRef.current?.changed(state)
  }, [state])

  // Avatar: saved straight away, only when it changes. If it does not fit, the kept image is dropped.
  const { avatar, savedUpload } = state.character
  useEffect(() => {
    if (avatar === undefined && savedUpload === undefined) return
    const outcome = session.saveAvatar(resolveAvatar({ avatar }), resolveSavedUpload({ savedUpload }))
    if (outcome.notice) notify(outcome.notice)
    if (outcome.resetAvatar) dispatch({ type: 'CLEAR_UPLOAD' })
  }, [avatar, savedUpload, session, notify])

  // Another tab saved: adopt a higher revision; ignore other keys and this tab's own writes.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      const change = session.readExternalChange(event.key, event.newValue)
      if (!change) return
      // Adopt without writing it back (that would bump the revision and ping-pong between tabs).
      saverRef.current?.skipNext()
      dispatch({ type: 'LOAD_STATE', state: change.state })
      notify(OTHER_TAB_NOTICE)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [session, notify])

  const value = useMemo(() => ({ state, dispatch }), [state])

  return <GameContext value={value}>{children}</GameContext>
}
