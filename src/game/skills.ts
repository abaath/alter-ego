import { ATTRIBUTES } from '../data/attributes'
import { SKILLS } from '../data/skills'
import type { AttributeKey } from '../types/character'
import type { GameState, Skill, SkillState, UnlockedSkill } from '../types/game'
import { levelFromXp } from './level'

/** One skill point per level after level 1, minus points already spent. Never negative. */
export function skillPointsAvailable(level: number, unlockedCount: number): number {
  if (!Number.isFinite(level)) {
    return 0
  }
  return Math.max(0, Math.floor(level) - 1 - unlockedCount)
}

export function getSkill(id: string): Skill | undefined {
  return SKILLS.find((skill) => skill.id === id)
}

/**
 * Locked: prerequisite missing, attribute too low, or no skill point (reason says which, in that order).
 * Available: everything met. Unlocked: a point has been spent on it.
 */
export function skillState(skill: Skill, state: GameState): SkillState {
  const unlockedIds = new Set(state.unlockedSkills.map((entry) => entry.id))
  if (unlockedIds.has(skill.id)) {
    return { status: 'unlocked' }
  }

  if (skill.prerequisite && !unlockedIds.has(skill.prerequisite)) {
    const prerequisiteName = getSkill(skill.prerequisite)?.name ?? skill.prerequisite
    return { status: 'locked', reason: `Requires ${prerequisiteName}` }
  }

  if (state.character.attributes[skill.attribute] < skill.requiredValue) {
    const label = ATTRIBUTES.find((attribute) => attribute.key === skill.attribute)?.label ?? skill.attribute
    return { status: 'locked', reason: `Needs ${label} ${skill.requiredValue}` }
  }

  const level = levelFromXp(state.character.totalXp)
  if (skillPointsAvailable(level, state.unlockedSkills.length) < 1) {
    return { status: 'locked', reason: 'Needs 1 skill point' }
  }

  return { status: 'available' }
}

export function canUnlockSkill(skill: Skill, state: GameState): boolean {
  return skillState(skill, state).status === 'available'
}

/** True when every skill in the attribute's branch is unlocked. */
export function isBranchComplete(attribute: AttributeKey, unlocked: readonly UnlockedSkill[]): boolean {
  const unlockedIds = new Set(unlocked.map((entry) => entry.id))
  return SKILLS.filter((skill) => skill.attribute === attribute).every((skill) => unlockedIds.has(skill.id))
}
