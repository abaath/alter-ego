import { ATTRIBUTES } from '../data/attributes'
import type { AttributeValues } from '../types/character'
import { AttributeCard } from './AttributeCard'
import { Frame } from './ui/Frame'

interface AttributesPanelProps {
  values: AttributeValues
}

export function AttributesPanel({ values }: AttributesPanelProps) {
  return (
    <Frame as="section" aria-labelledby="attributes-heading" chamfer="lg" className="p-6">
      <h2 id="attributes-heading" className="font-display text-lg font-semibold text-primary-text">
        Attributes
      </h2>
      <ul className="mt-4 space-y-3">
        {ATTRIBUTES.map((definition) => (
          <AttributeCard key={definition.key} definition={definition} value={values[definition.key]} />
        ))}
      </ul>
    </Frame>
  )
}
