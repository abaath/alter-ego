import type { AttributeDefinition } from '../types/character'

export const ATTRIBUTE_MAX = 100

export const ATTRIBUTES: readonly AttributeDefinition[] = [
  {
    key: 'strength',
    label: 'Strength',
    description: 'Physical training, movement and fitness.',
  },
  {
    key: 'discipline',
    label: 'Discipline',
    description: 'Keeping promises to yourself through habits and routines.',
  },
  {
    key: 'confidence',
    label: 'Confidence',
    description: 'Stepping outside your comfort zone and speaking up.',
  },
  {
    key: 'energy',
    label: 'Energy',
    description: 'Sleep, exercise, and healthy habits.',
  },
  {
    key: 'knowledge',
    label: 'Knowledge',
    description: 'Learning, reading and building skills.',
  },
]
