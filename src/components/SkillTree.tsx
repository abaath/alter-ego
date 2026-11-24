import { useMediaQuery } from '../hooks/useMediaQuery'
import type { GameState } from '../types/game'
import { OrganicTree } from './skillTree/OrganicTree'
import { SpineTree } from './skillTree/SpineTree'

interface SkillTreeProps {
  state: GameState
  onUnlock: (skillId: string) => void
}

/** Matches Tailwind's lg breakpoint. */
const WIDE_QUERY = '(min-width: 1024px)'

/**
 * Renders exactly one layout (so there is one set of skill buttons and no duplicate ids):
 * the organic tree on wide screens, the trunk-spine tree on phones and tablets.
 */
export function SkillTree({ state, onUnlock }: SkillTreeProps) {
  const isWide = useMediaQuery(WIDE_QUERY)
  return isWide ? <OrganicTree state={state} onUnlock={onUnlock} /> : <SpineTree state={state} onUnlock={onUnlock} />
}
