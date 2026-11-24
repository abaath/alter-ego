import { describe, expect, it } from 'vitest'
import type { AvatarChoice } from '../types/character'
import type { GameState, Quest } from '../types/game'
import { applyCompletion, applySkillUnlock, gameReducer } from './gameReducer'
import { addDays } from './dates'
import { skillPointsAvailable } from './skills'

const readDaily: Quest = {
  id: 'q-read',
  title: 'Read for 20 minutes',
  category: 'learning',
  attribute: 'knowledge',
  difficulty: 'medium',
  kind: 'daily',
}

const epicOnce: Quest = {
  id: 'q-epic',
  title: 'Wake up at 6 am seven days in a row',
  category: 'discipline',
  attribute: 'discipline',
  difficulty: 'epic',
  kind: 'one-time',
}

function makeState(): GameState {
  return {
    character: {
      name: 'AK',
      totalXp: 450,
      attributes: { strength: 10, discipline: 10, confidence: 10, energy: 10, knowledge: 10 },
    },
    quests: [readDaily, epicOnce],
    log: [],
    unlockedSkills: [],
    achievements: [],
  }
}

describe('applyCompletion', () => {
  it('adds XP, attribute points and a log entry', () => {
    const { state, result } = applyCompletion(makeState(), 'q-read', '2026-11-23')
    expect(state.character.totalXp).toBe(500)
    expect(state.character.attributes.knowledge).toBe(12)
    expect(state.character.attributes.strength).toBe(10)
    expect(state.log).toEqual([
      { questId: 'q-read', date: '2026-11-23', xp: 50, attribute: 'knowledge', points: 2 },
    ])
    expect(result).toEqual({
      questId: 'q-read',
      xp: 50,
      attribute: 'knowledge',
      points: 2,
      levelsGained: 1,
      newLevel: 2,
    })
  })

  it('reports 0 levels gained when the level does not change', () => {
    const start = { ...makeState(), character: { ...makeState().character, totalXp: 0 } }
    const { result } = applyCompletion(start, 'q-read', '2026-11-23')
    expect(result?.levelsGained).toBe(0)
    expect(result?.newLevel).toBe(1)
  })

  it('pays out an epic quest: 200 XP and +4 points', () => {
    const { state } = applyCompletion(makeState(), 'q-epic', '2026-11-23')
    expect(state.character.totalXp).toBe(650)
    expect(state.character.attributes.discipline).toBe(14)
  })

  it('a second completion of a daily quest on the same day changes nothing', () => {
    const once = applyCompletion(makeState(), 'q-read', '2026-11-23').state
    const twice = applyCompletion(once, 'q-read', '2026-11-23')
    expect(twice.state).toBe(once)
    expect(twice.result).toBeNull()
  })

  it('the same daily quest pays out again the next day', () => {
    const day1 = applyCompletion(makeState(), 'q-read', '2026-11-23').state
    const day2 = applyCompletion(day1, 'q-read', '2026-11-24')
    expect(day2.result).not.toBeNull()
    expect(day2.state.character.totalXp).toBe(550)
    expect(day2.state.log).toHaveLength(2)
  })

  it('a one-time quest cannot be repeated, even on a later day', () => {
    const done = applyCompletion(makeState(), 'q-epic', '2026-11-23').state
    const again = applyCompletion(done, 'q-epic', '2026-12-01')
    expect(again.state).toBe(done)
    expect(again.result).toBeNull()
  })

  it('ignores an unknown quest id', () => {
    const start = makeState()
    const { state, result } = applyCompletion(start, 'q-missing', '2026-11-23')
    expect(state).toBe(start)
    expect(result).toBeNull()
  })

  it('ignores an invalid date', () => {
    const start = makeState()
    const { state, result } = applyCompletion(start, 'q-read', '2026-02-30')
    expect(state).toBe(start)
    expect(result).toBeNull()
  })

  it('never changes the original state object', () => {
    const start = makeState()
    const snapshot = JSON.stringify(start)
    applyCompletion(start, 'q-read', '2026-11-23')
    expect(JSON.stringify(start)).toBe(snapshot)
  })
})

describe('gameReducer', () => {
  it('COMPLETE_QUEST applies the completion', () => {
    const state = gameReducer(makeState(), { type: 'COMPLETE_QUEST', questId: 'q-read', date: '2026-11-23' })
    expect(state.character.totalXp).toBe(500)
  })

  it('COMPLETE_QUEST twice on the same day only pays once', () => {
    const action = { type: 'COMPLETE_QUEST', questId: 'q-read', date: '2026-11-23' } as const
    const once = gameReducer(makeState(), action)
    const twice = gameReducer(once, action)
    expect(twice).toBe(once)
    expect(twice.character.totalXp).toBe(500)
    expect(twice.log).toHaveLength(1)
  })

  it('ADD_QUEST adds a quest with a cleaned title and description', () => {
    const state = gameReducer(makeState(), {
      type: 'ADD_QUEST',
      quest: { ...readDaily, id: 'q-new', title: '  Meditate   10 min ', description: '  Before  bed ' },
    })
    expect(state.quests).toHaveLength(3)
    expect(state.quests[2]).toEqual({ ...readDaily, id: 'q-new', title: 'Meditate 10 min', description: 'Before bed' })
  })

  it('ADD_QUEST leaves out an empty description', () => {
    const state = gameReducer(makeState(), {
      type: 'ADD_QUEST',
      quest: { ...readDaily, id: 'q-new', title: 'Meditate', description: '   ' },
    })
    expect(state.quests[2]).not.toHaveProperty('description')
  })

  it('ADD_QUEST ignores an empty title', () => {
    const start = makeState()
    const state = gameReducer(start, { type: 'ADD_QUEST', quest: { ...readDaily, id: 'q-new', title: '   ' } })
    expect(state).toBe(start)
  })

  it('ADD_QUEST ignores a duplicate id', () => {
    const start = makeState()
    const state = gameReducer(start, { type: 'ADD_QUEST', quest: { ...readDaily, title: 'Another' } })
    expect(state).toBe(start)
  })

  it('RENAME_CHARACTER cleans up the name', () => {
    const state = gameReducer(makeState(), { type: 'RENAME_CHARACTER', name: '  Ada   L  ' })
    expect(state.character.name).toBe('Ada L')
  })

  it('RENAME_CHARACTER keeps the old name when the new one is empty', () => {
    const start = makeState()
    const state = gameReducer(start, { type: 'RENAME_CHARACTER', name: '   ' })
    expect(state).toBe(start)
  })
})

describe('applyCompletion records the actual attribute gain', () => {
  const hardWorkout: Quest = {
    id: 'q-workout',
    title: '30-minute workout',
    category: 'fitness',
    attribute: 'strength',
    difficulty: 'hard',
    kind: 'daily',
  }

  function stateWithStrength(strength: number): GameState {
    const base = makeState()
    return {
      ...base,
      character: { ...base.character, attributes: { ...base.character.attributes, strength } },
      quests: [...base.quests, hardWorkout],
    }
  }

  it('99 + 3 logs +1 (capped at 100) and still awards full XP', () => {
    const { state, result } = applyCompletion(stateWithStrength(99), 'q-workout', '2026-11-23')
    expect(state.character.attributes.strength).toBe(100)
    expect(state.character.totalXp).toBe(550)
    expect(state.log).toEqual([
      { questId: 'q-workout', date: '2026-11-23', xp: 100, attribute: 'strength', points: 1 },
    ])
    expect(result?.points).toBe(1)
    expect(result?.xp).toBe(100)
  })

  it('an attribute already at 100 logs +0 and still awards full XP', () => {
    const { state, result } = applyCompletion(stateWithStrength(100), 'q-workout', '2026-11-23')
    expect(state.character.attributes.strength).toBe(100)
    expect(state.character.totalXp).toBe(550)
    expect(state.log[0].points).toBe(0)
    expect(result?.points).toBe(0)
    expect(result?.xp).toBe(100)
  })
})

describe('achievements are awarded by the reducer', () => {
  const DAY = '2026-11-23'

  it('the first completion awards First Quest, recorded with the date', () => {
    // The fixture has one daily quest, so completing it also completes all daily quests today.
    const { state, achievements } = applyCompletion(makeState(), 'q-read', DAY)
    expect(achievements).toEqual(['first-quest', 'all-daily-quests'])
    expect(state.achievements).toEqual([
      { id: 'first-quest', date: DAY },
      { id: 'all-daily-quests', date: DAY },
    ])
  })

  it('an achievement is never awarded twice', () => {
    const day1 = applyCompletion(makeState(), 'q-read', DAY)
    const day2 = applyCompletion(day1.state, 'q-read', addDays(DAY, 1))
    expect(day2.achievements).toEqual([])
    expect(day2.state.achievements.filter((a) => a.id === 'first-quest')).toHaveLength(1)
  })

  it('a blocked duplicate completion awards nothing', () => {
    const once = applyCompletion(makeState(), 'q-read', DAY).state
    expect(applyCompletion(once, 'q-read', DAY).achievements).toEqual([])
  })

  it('the 7-day streak is awarded on day 7 and stays after the streak breaks', () => {
    let state = makeState()
    let earnedOnDay7: string[] = []
    for (let i = 0; i < 7; i += 1) {
      const step = applyCompletion(state, 'q-read', addDays(DAY, i))
      state = step.state
      if (i === 6) earnedOnDay7 = step.achievements
    }
    expect(earnedOnDay7).toContain('streak-7')

    const afterGap = applyCompletion(state, 'q-read', addDays(DAY, 10)).state
    expect(afterGap.achievements.filter((a) => a.id === 'streak-7')).toEqual([
      { id: 'streak-7', date: addDays(DAY, 6) },
    ])
  })

  it('COMPLETE_QUEST through the reducer records achievements', () => {
    const state = gameReducer(makeState(), { type: 'COMPLETE_QUEST', questId: 'q-read', date: DAY })
    expect(state.achievements.map((a) => a.id)).toEqual(['first-quest', 'all-daily-quests'])
  })
})

describe('applySkillUnlock', () => {
  const DAY = '2026-11-23'

  function skillState(totalXp: number, strength: number): GameState {
    const base = makeState()
    return {
      ...base,
      character: { ...base.character, totalXp, attributes: { ...base.character.attributes, strength } },
    }
  }

  it('spends a point, records the unlock and awards First Skill', () => {
    const { state, result, achievements } = applySkillUnlock(skillState(500, 15), 'strength-1', DAY)
    expect(state.unlockedSkills).toEqual([{ id: 'strength-1', date: DAY }])
    expect(skillPointsAvailable(2, state.unlockedSkills.length)).toBe(0)
    expect(result).toEqual({ skillId: 'strength-1' })
    expect(achievements).toEqual(['first-skill'])
  })

  it('is blocked without a skill point', () => {
    const start = skillState(0, 15)
    const { state, result, achievements } = applySkillUnlock(start, 'strength-1', DAY)
    expect(state).toBe(start)
    expect(result).toBeNull()
    expect(achievements).toEqual([])
  })

  it('is blocked without the prerequisite skill', () => {
    const start = skillState(1000, 25)
    expect(applySkillUnlock(start, 'strength-2', DAY).state).toBe(start)
  })

  it('is blocked when the attribute is too low', () => {
    const start = skillState(500, 14)
    expect(applySkillUnlock(start, 'strength-1', DAY).state).toBe(start)
  })

  it('ignores a duplicate unlock', () => {
    const once = applySkillUnlock(skillState(1000, 15), 'strength-1', DAY).state
    expect(applySkillUnlock(once, 'strength-1', DAY).state).toBe(once)
  })

  it('ignores an unknown skill id and an invalid date', () => {
    const start = skillState(500, 15)
    expect(applySkillUnlock(start, 'nope', DAY).state).toBe(start)
    expect(applySkillUnlock(start, 'strength-1', '2026-02-30').state).toBe(start)
  })

  it('UNLOCK_SKILL through the reducer unlocks the skill', () => {
    const state = gameReducer(skillState(500, 15), { type: 'UNLOCK_SKILL', skillId: 'strength-1', date: DAY })
    expect(state.unlockedSkills.map((s) => s.id)).toEqual(['strength-1'])
  })

  it('completing a branch with the third unlock awards Branch Master', () => {
    const first = applySkillUnlock(skillState(1500, 40), 'strength-1', DAY)
    const second = applySkillUnlock(first.state, 'strength-2', DAY)
    const third = applySkillUnlock(second.state, 'strength-3', DAY)
    expect(first.achievements).toEqual(['first-skill'])
    expect(second.achievements).toEqual([])
    expect(third.achievements).toEqual(['branch-master'])
  })
})

describe('SET_AVATAR', () => {
  const upload = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA='

  it('sets a built-in emblem and changes nothing else', () => {
    const start = makeState()
    const state = gameReducer(start, { type: 'SET_AVATAR', avatar: { kind: 'emblem', id: 'vanguard' } })
    expect(state.character.avatar).toEqual({ kind: 'emblem', id: 'vanguard' })
    expect({ ...state.character, avatar: undefined }).toEqual({ ...start.character, avatar: undefined })
    expect(state.quests).toBe(start.quests)
    expect(start.character.avatar).toBeUndefined()
  })

  it('sets an uploaded image and cleans its description', () => {
    const state = gameReducer(makeState(), {
      type: 'SET_AVATAR',
      avatar: { kind: 'upload', dataUrl: upload, description: '  me   on the  trail ' },
    })
    expect(state.character.avatar).toEqual({ kind: 'upload', dataUrl: upload, description: 'me on the trail' })
  })

  it('switches from an uploaded image back to an emblem', () => {
    const withUpload = gameReducer(makeState(), { type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: upload } })
    const state = gameReducer(withUpload, { type: 'SET_AVATAR', avatar: { kind: 'emblem', id: 'seeker' } })
    expect(state.character.avatar).toEqual({ kind: 'emblem', id: 'seeker' })
  })

  it.each([
    ['an unknown emblem', { kind: 'emblem', id: 'dragon' }],
    ['an SVG data URL', { kind: 'upload', dataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }],
    ['a remote URL', { kind: 'upload', dataUrl: 'https://example.com/me.png' }],
    ['null', null],
  ])('ignores an invalid payload (%s) and returns the same state', (_label, avatar) => {
    const start = makeState()
    expect(gameReducer(start, { type: 'SET_AVATAR', avatar: avatar as unknown as AvatarChoice })).toBe(start)
  })

  it('returns the same state when the avatar is unchanged', () => {
    const start = gameReducer(makeState(), { type: 'SET_AVATAR', avatar: { kind: 'emblem', id: 'sage' } })
    expect(gameReducer(start, { type: 'SET_AVATAR', avatar: { kind: 'emblem', id: 'sage' } })).toBe(start)
  })
})

describe('saved uploads', () => {
  const imageA = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA='
  const imageB = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='

  it('SET_AVATAR with an upload also saves it as the saved image', () => {
    const state = gameReducer(makeState(), {
      type: 'SET_AVATAR',
      avatar: { kind: 'upload', dataUrl: imageA, description: ' me ' },
    })
    expect(state.character.savedUpload).toEqual({ dataUrl: imageA, description: 'me' })
  })

  it('choosing an emblem keeps the saved image', () => {
    const withUpload = gameReducer(makeState(), { type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: imageA } })
    const state = gameReducer(withUpload, { type: 'SET_AVATAR', avatar: { kind: 'emblem', id: 'oracle' } })
    expect(state.character.avatar).toEqual({ kind: 'emblem', id: 'oracle' })
    expect(state.character.savedUpload).toEqual({ dataUrl: imageA })
  })

  it('uploading a new image replaces the saved one', () => {
    const first = gameReducer(makeState(), { type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: imageA } })
    const state = gameReducer(first, { type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: imageB } })
    expect(state.character.savedUpload).toEqual({ dataUrl: imageB })
  })

  it('editing the description of the active upload updates the saved image too', () => {
    const first = gameReducer(makeState(), { type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: imageA } })
    const state = gameReducer(first, {
      type: 'SET_AVATAR',
      avatar: { kind: 'upload', dataUrl: imageA, description: 'summit' },
    })
    expect(state.character.savedUpload).toEqual({ dataUrl: imageA, description: 'summit' })
  })

  it('fills in a missing saved image when the active upload is set again', () => {
    const start = makeState()
    start.character = { ...start.character, avatar: { kind: 'upload', dataUrl: imageA } }
    const state = gameReducer(start, { type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: imageA } })
    expect(state).not.toBe(start)
    expect(state.character.savedUpload).toEqual({ dataUrl: imageA })
  })

  it('returns the same state when both the avatar and the saved image are unchanged', () => {
    const start = gameReducer(makeState(), { type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: imageA } })
    expect(gameReducer(start, { type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: imageA } })).toBe(start)
  })

  it('CLEAR_UPLOAD removes the saved image and keeps an active emblem', () => {
    const withUpload = gameReducer(makeState(), { type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: imageA } })
    const onEmblem = gameReducer(withUpload, { type: 'SET_AVATAR', avatar: { kind: 'emblem', id: 'sage' } })
    const state = gameReducer(onEmblem, { type: 'CLEAR_UPLOAD' })
    expect(state.character.avatar).toEqual({ kind: 'emblem', id: 'sage' })
    expect('savedUpload' in state.character).toBe(false)
  })

  it('CLEAR_UPLOAD falls back to the default emblem when the removed image was active', () => {
    const withUpload = gameReducer(makeState(), { type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: imageA } })
    const state = gameReducer(withUpload, { type: 'CLEAR_UPLOAD' })
    expect(state.character.avatar).toEqual({ kind: 'emblem', id: 'seeker' })
    expect('savedUpload' in state.character).toBe(false)
  })

  it('CLEAR_UPLOAD also removes a corrupted saved image', () => {
    const start = makeState()
    start.character = { ...start.character, savedUpload: { dataUrl: 'javascript:alert(1)' } }
    const state = gameReducer(start, { type: 'CLEAR_UPLOAD' })
    expect('savedUpload' in state.character).toBe(false)
  })

  it('CLEAR_UPLOAD returns the same state when there is nothing to remove', () => {
    const start = makeState()
    expect(gameReducer(start, { type: 'CLEAR_UPLOAD' })).toBe(start)
  })
})

describe('LOAD_STATE (adopting a newer save from another tab)', () => {
  const image = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA='

  function otherTab(): GameState {
    const base = makeState()
    return {
      ...base,
      character: { ...base.character, name: 'Other tab', totalXp: 900 },
      log: [{ questId: 'q-read', date: '2026-11-24', xp: 50, attribute: 'knowledge', points: 2 }],
      unlockedSkills: [{ id: 'knowledge-1', date: '2026-11-24' }],
      achievements: [{ id: 'first-quest', date: '2026-11-24' }],
    }
  }

  it('replaces the game progress with the loaded state', () => {
    const state = gameReducer(makeState(), { type: 'LOAD_STATE', state: otherTab() })
    expect(state.character.name).toBe('Other tab')
    expect(state.character.totalXp).toBe(900)
    expect(state.log).toEqual(otherTab().log)
    expect(state.unlockedSkills).toEqual(otherTab().unlockedSkills)
    expect(state.achievements).toEqual(otherTab().achievements)
    expect(state.quests).toEqual(otherTab().quests)
  })

  it("keeps this tab's avatar and kept image (they are saved under their own key)", () => {
    const start = gameReducer(makeState(), { type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: image } })
    const incoming = { ...otherTab(), character: { ...otherTab().character, avatar: { kind: 'emblem' as const, id: 'oracle' as const } } }
    const state = gameReducer(start, { type: 'LOAD_STATE', state: incoming })
    expect(state.character.avatar).toEqual({ kind: 'upload', dataUrl: image })
    expect(state.character.savedUpload).toEqual({ dataUrl: image })
  })

  it('does not add avatar fields when this tab has none', () => {
    const state = gameReducer(makeState(), { type: 'LOAD_STATE', state: otherTab() })
    expect('avatar' in state.character).toBe(false)
    expect('savedUpload' in state.character).toBe(false)
  })
})
