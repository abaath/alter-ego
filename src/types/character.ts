export type AttributeKey =
  | 'strength'
  | 'discipline'
  | 'confidence'
  | 'energy'
  | 'knowledge'

export interface AttributeDefinition {
  key: AttributeKey
  label: string
  description: string
}

export type AttributeValues = Record<AttributeKey, number>

/** Built-in original angular emblems. 'seeker' is the classic silhouette and the default. */
export type EmblemId = 'seeker' | 'vanguard' | 'sage' | 'warden' | 'striker' | 'oracle'

/**
 * The character's avatar: a built-in emblem, or the player's own image (already resized to
 * 256px and re-encoded on this device, stored as a data URL; never uploaded anywhere).
 */
export type AvatarChoice =
  | { kind: 'emblem'; id: EmblemId }
  | { kind: 'upload'; dataUrl: string; description?: string }

/** The player's last uploaded image, kept as a choice even while an emblem is active. */
export interface SavedUpload {
  dataUrl: string
  description?: string
}

export interface Character {
  name: string
  totalXp: number
  attributes: AttributeValues
  /** Optional so older saves still load; a missing or invalid value falls back to the default emblem. */
  avatar?: AvatarChoice
  /**
   * Optional; revalidated like an upload (invalid means "no saved image").
   * Phase 5 note: persist this together with `avatar` (alter-ego:avatar key) and cover it with the
   * storage-full fallback toast.
   */
  savedUpload?: SavedUpload
}

export interface QuestStats {
  totalCompleted: number
  completedThisWeek: number
  currentStreakDays: number
  bestStreakDays: number
}
