import { useMemo, useReducer } from 'react'
import type { ReactNode } from 'react'
import { INITIAL_GAME_STATE } from '../data/initialGameState'
import { gameReducer } from '../game/gameReducer'
import { GameContext } from './gameContext'

interface GameProviderProps {
  children: ReactNode
}

// State lives in memory only; it resets on refresh until Phase 5 adds saving.
export function GameProvider({ children }: GameProviderProps) {
  const [state, dispatch] = useReducer(gameReducer, INITIAL_GAME_STATE)
  const value = useMemo(() => ({ state, dispatch }), [state])

  return <GameContext value={value}>{children}</GameContext>
}
