export const XP_PER_LEVEL = 500

/** Turns any input into a whole number of XP that is 0 or more. */
function sanitizeXp(totalXp: number): number {
  if (!Number.isFinite(totalXp) || totalXp < 0) {
    return 0
  }
  return Math.floor(totalXp)
}

/** Level 1 at 0 XP, level 2 at 500 XP, level 3 at 1000 XP, and so on. */
export function levelFromXp(totalXp: number): number {
  return Math.floor(sanitizeXp(totalXp) / XP_PER_LEVEL) + 1
}

/** How much XP has been earned since the start of the current level. */
export function xpIntoLevel(totalXp: number): number {
  return sanitizeXp(totalXp) % XP_PER_LEVEL
}

/** How many levels were gained going from oldXp to newXp. Never negative. */
export function levelsGained(oldXp: number, newXp: number): number {
  return Math.max(0, levelFromXp(newXp) - levelFromXp(oldXp))
}
