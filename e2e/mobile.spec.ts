import { expect, test } from '@playwright/test'
import { completeQuest, openTab } from './helpers'

/** Runs in the mobile-375 project (375 x 812, touch). */
test.describe('mobile 375px', () => {
  for (const tab of ['Character', 'Quests', 'Skills', 'Achievements'] as const) {
    test(`${tab}: no horizontal scrolling`, async ({ page }) => {
      await page.goto('/')
      await openTab(page, tab)
      const widths = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }))
      expect(widths.scroll).toBeLessThanOrEqual(widths.client)
    })
  }

  test('the tab bar starts at the left edge and every tab can be reached', async ({ page }) => {
    await page.goto('/')
    const first = await page.getByRole('tab', { name: 'Character' }).boundingBox()
    expect(first!.x).toBeGreaterThanOrEqual(0)
    const last = page.getByRole('tab', { name: 'Achievements' })
    await last.tap()
    await expect(last).toHaveAttribute('aria-selected', 'true')
    const box = await last.boundingBox()
    expect(box!.x + box!.width).toBeLessThanOrEqual(375)
  })

  test('the avatar picker fits the screen and its buttons can be reached', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Change avatar' }).tap()
    const dialog = page.getByRole('dialog', { name: 'Choose your avatar' })
    const box = await dialog.boundingBox()
    expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(375)
    const save = dialog.getByRole('button', { name: 'Save' })
    await save.scrollIntoViewIfNeeded()
    await expect(save).toBeInViewport()
  })

  test('a toast stays on screen and does not cover the tab bar', async ({ page }) => {
    await page.goto('/')
    await openTab(page, 'Quests')
    await completeQuest(page, 'Drink a glass of water')
    const toast = page.getByText('First Quest', { exact: false }).first()
    await expect(toast).toBeVisible()
    const toastBox = await toast.boundingBox()
    const tabs = await page.getByRole('tablist', { name: 'Main sections' }).boundingBox()
    expect(toastBox!.x + toastBox!.width).toBeLessThanOrEqual(375)
    expect(toastBox!.y).toBeGreaterThan(tabs!.y + tabs!.height)
  })
})
