import type { GameState } from '../types/game'

/** Fresh start: level 1, every attribute at 10, five starter quests, empty log. */
export const INITIAL_GAME_STATE: GameState = {
  character: {
    name: 'AK',
    totalXp: 0,
    attributes: {
      strength: 10,
      discipline: 10,
      confidence: 10,
      energy: 10,
      knowledge: 10,
    },
  },
  quests: [
    {
      id: 'starter-water',
      title: 'Drink a glass of water',
      category: 'health',
      attribute: 'energy',
      difficulty: 'easy',
      kind: 'daily',
    },
    {
      id: 'starter-read',
      title: 'Read for 20 minutes',
      category: 'learning',
      attribute: 'knowledge',
      difficulty: 'medium',
      kind: 'daily',
    },
    {
      id: 'starter-workout',
      title: '30-minute workout',
      category: 'fitness',
      attribute: 'strength',
      difficulty: 'hard',
      kind: 'daily',
    },
    {
      id: 'starter-introduce',
      title: 'Introduce yourself to someone new',
      category: 'social',
      attribute: 'confidence',
      difficulty: 'medium',
      kind: 'one-time',
    },
    {
      id: 'starter-early-week',
      title: 'Wake up at 6 am seven days in a row',
      description: 'Mark this done once you have managed a full week of 6 am starts.',
      category: 'discipline',
      attribute: 'discipline',
      difficulty: 'epic',
      kind: 'one-time',
    },
  ],
  log: [],
  unlockedSkills: [],
  achievements: [],
}
