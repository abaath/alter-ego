import { ATTRIBUTE_MAX } from '../data/attributes'
import type { AttributeKey, AttributeValues } from '../types/character'
import type { Difficulty } from '../types/game'

export interface Reward {
  xp: number
  points: number
}

/** Fixed rewards by difficulty. Quests cannot set their own XP. */
export const REWARDS: Readonly<Record<Difficulty, Reward>> = {
  easy: { xp: 25, points: 1 },
  medium: { xp: 50, points: 2 },
  hard: { xp: 100, points: 3 },
  epic: { xp: 200, points: 4 },
}

export function rewardFor(difficulty: Difficulty): Reward {
  return { ...REWARDS[difficulty] }
}

/** Returns new attribute values with `points` added to `key`, capped at ATTRIBUTE_MAX. */
export function applyAttributeGain(
  values: AttributeValues,
  key: AttributeKey,
  points: number,
): AttributeValues {
  const next = Math.min(ATTRIBUTE_MAX, Math.max(0, values[key] + points))
  return { ...values, [key]: next }
}

/** Reward message, e.g. '+50 XP · +2 Knowledge', or '+50 XP · Discipline is maxed' for a 0 gain. */
export function formatReward(xp: number, points: number, attributeLabel: string): string {
  const attributePart = points > 0 ? `+${points} ${attributeLabel}` : `${attributeLabel} is maxed`
  return `+${xp} XP · ${attributePart}`
}
