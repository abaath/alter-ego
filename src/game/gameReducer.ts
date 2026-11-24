import type { AttributeKey } from '../types/character'
import type { GameState, Quest } from '../types/game'
import { isDateKey } from './dates'
import { levelFromXp, levelsGained } from './level'
import { normalizeName } from './name'
import { canComplete, normalizeQuestDescription, normalizeQuestTitle } from './quests'
import { applyAttributeGain, rewardFor } from './rewards'

export type GameAction =
  | { type: 'ADD_QUEST'; quest: Quest }
  | { type: 'COMPLETE_QUEST'; questId: string; date: string }
  | { type: 'RENAME_CHARACTER'; name: string }

/** What a successful completion earned, for the reward message and level-up modal. */
export interface CompletionResult {
  questId: string
  xp: number
  attribute: AttributeKey
  points: number
  levelsGained: number
  newLevel: number
}

/**
 * Completes a quest on `date` if the rules allow it.
 * Returns the same state object and a null result when nothing should change.
 */
export function applyCompletion(
  state: GameState,
  questId: string,
  date: string,
): { state: GameState; result: CompletionResult | null } {
  const quest = state.quests.find((candidate) => candidate.id === questId)
  if (!quest || !isDateKey(date) || !canComplete(quest, state.log, date)) {
    return { state, result: null }
  }

  const reward = rewardFor(quest.difficulty)
  const oldXp = state.character.totalXp
  const newXp = oldXp + reward.xp

  // XP is always awarded in full; attribute points are capped, so record what was actually gained.
  const attributes = applyAttributeGain(state.character.attributes, quest.attribute, reward.points)
  const pointsGained = attributes[quest.attribute] - state.character.attributes[quest.attribute]

  const nextState: GameState = {
    ...state,
    character: {
      ...state.character,
      totalXp: newXp,
      attributes,
    },
    log: [
      ...state.log,
      { questId, date, xp: reward.xp, attribute: quest.attribute, points: pointsGained },
    ],
  }

  return {
    state: nextState,
    result: {
      questId,
      xp: reward.xp,
      attribute: quest.attribute,
      points: pointsGained,
      levelsGained: levelsGained(oldXp, newXp),
      newLevel: levelFromXp(newXp),
    },
  }
}

function addQuest(state: GameState, incoming: Quest): GameState {
  const title = normalizeQuestTitle(incoming.title)
  if (title === '' || state.quests.some((quest) => quest.id === incoming.id)) {
    return state
  }
  const { description, ...rest } = incoming
  const cleanDescription = normalizeQuestDescription(description ?? '')
  const quest: Quest = cleanDescription
    ? { ...rest, title, description: cleanDescription }
    : { ...rest, title }
  return { ...state, quests: [...state.quests, quest] }
}

function renameCharacter(state: GameState, input: string): GameState {
  const name = normalizeName(input, state.character.name)
  if (name === state.character.name) {
    return state
  }
  return { ...state, character: { ...state.character, name } }
}

/** Pure reducer: never reads the clock or storage, never changes `state` in place. */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'ADD_QUEST':
      return addQuest(state, action.quest)
    case 'COMPLETE_QUEST':
      return applyCompletion(state, action.questId, action.date).state
    case 'RENAME_CHARACTER':
      return renameCharacter(state, action.name)
  }
}
