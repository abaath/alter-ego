import { describe, expect, it } from 'vitest'
import { planAvatarSave } from './avatarSave'

const imageA = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA='
const imageB = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='

describe('planAvatarSave (turns the picker draft into reducer actions on Save)', () => {
  it('just sets an emblem when the saved image did not change', () => {
    expect(planAvatarSave({ dataUrl: imageA }, { dataUrl: imageA }, { kind: 'emblem', id: 'sage' })).toEqual([
      { type: 'SET_AVATAR', avatar: { kind: 'emblem', id: 'sage' } },
    ])
  })

  it('just sets the upload when it is the chosen avatar (SET_AVATAR saves it too)', () => {
    expect(planAvatarSave(null, { dataUrl: imageA }, { kind: 'upload', dataUrl: imageA })).toEqual([
      { type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: imageA } },
    ])
  })

  it('keeps a newly uploaded image as the saved one even when an emblem is chosen', () => {
    expect(planAvatarSave({ dataUrl: imageA }, { dataUrl: imageB }, { kind: 'emblem', id: 'oracle' })).toEqual([
      { type: 'SET_AVATAR', avatar: { kind: 'upload', dataUrl: imageB } },
      { type: 'SET_AVATAR', avatar: { kind: 'emblem', id: 'oracle' } },
    ])
  })

  it('removes the saved image first when Remove was pressed', () => {
    expect(planAvatarSave({ dataUrl: imageA }, null, { kind: 'emblem', id: 'seeker' })).toEqual([
      { type: 'CLEAR_UPLOAD' },
      { type: 'SET_AVATAR', avatar: { kind: 'emblem', id: 'seeker' } },
    ])
  })

  it('does not clear anything when there was no saved image', () => {
    expect(planAvatarSave(null, null, { kind: 'emblem', id: 'warden' })).toEqual([
      { type: 'SET_AVATAR', avatar: { kind: 'emblem', id: 'warden' } },
    ])
  })
})
