import type { Skill } from '../types/game'

/** Attribute value each tier needs. Tier 2 and 3 also need the previous tier. */
export const TIER_REQUIREMENTS: Readonly<Record<1 | 2 | 3, number>> = { 1: 15, 2: 25, 3: 40 }

export const SKILLS: readonly Skill[] = [
  // Strength
  { id: 'strength-1', name: 'Conditioned', description: 'Training is part of your week.', attribute: 'strength', tier: 1, requiredValue: 15 },
  { id: 'strength-2', name: 'Powerhouse', description: 'Hard workouts no longer feel out of reach.', attribute: 'strength', tier: 2, requiredValue: 25, prerequisite: 'strength-1' },
  { id: 'strength-3', name: 'Titan', description: 'Physical strength you have built, rep by rep.', attribute: 'strength', tier: 3, requiredValue: 40, prerequisite: 'strength-2' },
  // Discipline
  { id: 'discipline-1', name: 'Routine', description: 'You keep small promises to yourself.', attribute: 'discipline', tier: 1, requiredValue: 15 },
  { id: 'discipline-2', name: 'Focus', description: 'You can stay on one task without drifting.', attribute: 'discipline', tier: 2, requiredValue: 25, prerequisite: 'discipline-1' },
  { id: 'discipline-3', name: 'Unbreakable', description: 'Your habits hold, even on hard days.', attribute: 'discipline', tier: 3, requiredValue: 40, prerequisite: 'discipline-2' },
  // Confidence
  { id: 'confidence-1', name: 'Speak Up', description: 'You share your view when it matters.', attribute: 'confidence', tier: 1, requiredValue: 15 },
  { id: 'confidence-2', name: 'Presence', description: 'People notice when you walk into a room.', attribute: 'confidence', tier: 2, requiredValue: 25, prerequisite: 'confidence-1' },
  { id: 'confidence-3', name: 'Leader', description: 'Others look to you to set the direction.', attribute: 'confidence', tier: 3, requiredValue: 40, prerequisite: 'confidence-2' },
  // Energy
  { id: 'energy-1', name: 'Rested', description: 'Sleep and recovery are part of the plan.', attribute: 'energy', tier: 1, requiredValue: 15 },
  { id: 'energy-2', name: 'Vital', description: 'You have energy left at the end of the day.', attribute: 'energy', tier: 2, requiredValue: 25, prerequisite: 'energy-1' },
  { id: 'energy-3', name: 'Boundless', description: 'Healthy habits keep you going strong.', attribute: 'energy', tier: 3, requiredValue: 40, prerequisite: 'energy-2' },
  // Knowledge
  { id: 'knowledge-1', name: 'Curious', description: 'You learn something new on purpose.', attribute: 'knowledge', tier: 1, requiredValue: 15 },
  { id: 'knowledge-2', name: 'Scholar', description: 'Reading and study are a steady habit.', attribute: 'knowledge', tier: 2, requiredValue: 25, prerequisite: 'knowledge-1' },
  { id: 'knowledge-3', name: 'Sage', description: 'You turn what you learn into skill.', attribute: 'knowledge', tier: 3, requiredValue: 40, prerequisite: 'knowledge-2' },
]
