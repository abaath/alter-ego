import { expect, test } from '@playwright/test'
import { GAME_KEY, completeQuest, openTab, savedGame, seed } from './helpers'

test('two open tabs: progress in one shows up in the other', async ({ context }) => {
  const a = await context.newPage()
  const b = await context.newPage()
  await a.goto('/')
  await b.goto('/')
  await openTab(a, 'Quests')
  await completeQuest(a, 'Drink a glass of water')
  await expect(b.getByText('Updated with progress from another tab.')).toBeVisible()
  await expect(b.getByText('25 / 500 XP')).toBeVisible()
})

test('keyboard: arrow keys move between the main tabs', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('tab', { name: 'Character' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Quests' })).toBeFocused()
  await expect(page.getByRole('tab', { name: 'Quests' })).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('End')
  await expect(page.getByRole('tab', { name: 'Achievements' })).toBeFocused()
})

test('keyboard: the avatar picker opens on the selected tile, and Escape closes it and returns focus', async ({ page }) => {
  await page.goto('/')
  const open = page.getByRole('button', { name: 'Change avatar' })
  await open.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Choose your avatar' })
  await expect(dialog.getByRole('radio', { name: 'Seeker' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(open).toBeFocused()
})

test('keyboard: the level-up dialog takes focus and Enter closes it', async ({ page }) => {
  await seed(page, { [GAME_KEY]: savedGame({ totalXp: 490 }) })
  await page.goto('/')
  await openTab(page, 'Quests')
  await completeQuest(page, 'Drink a glass of water')
  const levelUp = page.getByRole('dialog', { name: 'Level 2' })
  await expect(levelUp).toBeVisible()
  await expect(levelUp.getByRole('button', { name: 'Continue' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(levelUp).toBeHidden()
})

test('reduced motion: decorative animations are switched off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await openTab(page, 'Skills')
  const running = await page.evaluate(
    () =>
      [...document.querySelectorAll('[class*="animate-"]')].filter((el) => getComputedStyle(el).animationName !== 'none')
        .length,
  )
  expect(running).toBe(0)
})
