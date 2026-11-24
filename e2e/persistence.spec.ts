import { expect, test } from '@playwright/test'
import { GAME_KEY, completeQuest, openTab, readKey, savedGame, seed, stat, waitForRevision } from './helpers'

test.describe('saving and loading (production build)', () => {
  test('a fresh visit writes nothing until something changes', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(1500)
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([])
  })

  test('progress survives a reload, with no console errors', async ({ page }) => {
    const errors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    page.on('pageerror', (error) => errors.push(error.message))

    await page.goto('/')
    await openTab(page, 'Quests')
    await completeQuest(page, 'Drink a glass of water')
    await waitForRevision(page, 1)

    await page.reload()
    await expect(page.getByText('25 / 500 XP')).toBeVisible()
    await openTab(page, 'Quests')
    await expect(page.getByRole('button', { name: 'Done today: Drink a glass of water' })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('a corrupted save loads the starting state with a notice instead of crashing', async ({ page }) => {
    await seed(page, { [GAME_KEY]: '{"version":1,"revision":4,"state":{"character":' })
    await page.goto('/')
    await expect(page.getByText('Some saved progress could not be read and was repaired.')).toBeVisible()
    await expect(page.getByRole('tablist', { name: 'Main sections' })).toBeVisible()
    await expect(page.getByText('0 / 500 XP')).toBeVisible()
  })

  test('an old unversioned save is migrated and loads', async ({ page }) => {
    const bare = JSON.parse(savedGame({ name: 'Old Save', totalXp: 120 })).state
    await seed(page, { [GAME_KEY]: JSON.stringify(bare) })
    await page.goto('/')
    await expect(page.getByText('Old Save')).toBeVisible()
    await expect(page.getByText('120 / 500 XP')).toBeVisible()
  })

  test('partial data keeps what is valid', async ({ page }) => {
    const partial = JSON.parse(savedGame({ name: 'Partial', totalXp: 75 }))
    delete partial.state.log
    partial.state.character.attributes.strength = 9999
    await seed(page, { [GAME_KEY]: JSON.stringify(partial) })
    await page.goto('/')
    await expect(page.getByText('Partial')).toBeVisible()
    await expect(page.getByText('75 / 500 XP')).toBeVisible()
  })

  test('a save from a newer version is never overwritten', async ({ page }) => {
    const newer = JSON.stringify({ version: 99, revision: 1, state: { from: 'the future' } })
    await seed(page, { [GAME_KEY]: newer })
    await page.goto('/')
    await expect(page.getByText(/This save is from a newer version of ALTER EGO/)).toBeVisible()
    await openTab(page, 'Quests')
    await completeQuest(page, 'Drink a glass of water')
    await page.waitForTimeout(1500)
    expect(await readKey(page, GAME_KEY)).toBe(newer)
  })
})

test.describe('daily reset (local dates, controlled clock)', () => {
  test('daily quests come back the next day and the streak continues', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 10, 24, 10, 0, 0) })
    await page.goto('/')
    await openTab(page, 'Quests')
    await completeQuest(page, 'Drink a glass of water')
    await page.clock.runFor(1000)
    await waitForRevision(page, 1)

    await page.clock.setSystemTime(new Date(2026, 10, 25, 10, 0, 0))
    await page.reload()
    await openTab(page, 'Quests')
    await completeQuest(page, 'Drink a glass of water')
    await page.clock.runFor(1000)
    await openTab(page, 'Character')
    await expect(stat(page, 'Current streak')).toHaveText('2 days')
    await expect(stat(page, 'Quests completed')).toHaveText('2')
  })

  test('a tab left open overnight rolls over without a reload', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 10, 24, 23, 59, 0) })
    await page.goto('/')
    await openTab(page, 'Quests')
    await completeQuest(page, 'Drink a glass of water')
    await expect(page.getByRole('button', { name: 'Done today: Drink a glass of water' })).toBeVisible()
    await page.clock.runFor(2 * 60_000)
    await expect(page.getByRole('button', { name: 'Complete: Drink a glass of water' })).toBeVisible()
  })
})
