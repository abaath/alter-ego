import { BookOpen, Crown, Dumbbell, Target, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { AttributeKey } from '../types/character'

/** One icon per attribute, shared by attribute cards and quest cards. */
export const ATTRIBUTE_ICONS: Readonly<Record<AttributeKey, LucideIcon>> = {
  strength: Dumbbell,
  discipline: Target,
  confidence: Crown,
  energy: Zap,
  knowledge: BookOpen,
}
