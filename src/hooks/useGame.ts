import { useContext } from 'react'
import { GameContext } from '../state/gameContext'
import type { GameContextValue } from '../state/gameContext'

/** Game state and dispatch. Must be used inside <GameProvider>. */
export function useGame(): GameContextValue {
  const value = useContext(GameContext)
  if (value === null) {
    throw new Error('useGame must be used inside <GameProvider>')
  }
  return value
}
