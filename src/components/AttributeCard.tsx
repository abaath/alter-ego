import { BookOpen, Crown, Dumbbell, Target, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { ATTRIBUTE_MAX } from '../data/attributes'
import type { AttributeDefinition, AttributeKey } from '../types/character'
import { ProgressBar } from './ProgressBar'

const ATTRIBUTE_ICONS: Record<AttributeKey, LucideIcon> = {
  strength: Dumbbell,
  discipline: Target,
  confidence: Crown,
  energy: Zap,
  knowledge: BookOpen,
}

interface AttributeCardProps {
  definition: AttributeDefinition
  value: number
}

export function AttributeCard({ definition, value }: AttributeCardProps) {
  const Icon = ATTRIBUTE_ICONS[definition.key]

  return (
    <li className="rounded-xl border border-primary/20 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon size={18} aria-hidden="true" className="text-primary" />
          <h3 className="font-semibold text-fg">{definition.label}</h3>
        </div>
        <span className="text-sm font-semibold text-fg">
          {value} / {ATTRIBUTE_MAX}
        </span>
      </div>
      <p className="mt-1 text-sm text-secondary">{definition.description}</p>
      <div className="mt-3">
        <ProgressBar value={value} max={ATTRIBUTE_MAX} label={definition.label} tone="primary" />
      </div>
    </li>
  )
}
