import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { AVATAR_KEY, completeQuest, makePng, openTab, readKey, waitForRevision } from './helpers'

function avatar(page: Page) {
  return page.getByRole('img', { name: /^Avatar for AK/ }).first()
}

async function uploadAndSave(page: Page) {
  const png = await makePng(page)
  await page.getByRole('button', { name: 'Change avatar' }).click()
  const dialog = page.getByRole('dialog', { name: 'Choose your avatar' })
  await dialog.locator('input[type="file"]').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: png })
  await expect(dialog.getByRole('radio', { name: 'Your image' })).toBeChecked()
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
}

test.describe('avatar persistence (its own key)', () => {
  test('an uploaded image survives a reload; Remove image deletes it', async ({ page }) => {
    await page.goto('/')
    await uploadAndSave(page)
    await expect(avatar(page)).toHaveAccessibleName(/custom image/)
    const stored = JSON.parse((await readKey(page, AVATAR_KEY))!)
    expect(stored.version).toBe(1)
    expect(stored.avatar.kind).toBe('upload')

    await page.reload()
    await expect(avatar(page)).toHaveAccessibleName(/custom image/)

    await page.getByRole('button', { name: 'Change avatar' }).click()
    const dialog = page.getByRole('dialog', { name: 'Choose your avatar' })
    await dialog.getByRole('button', { name: 'Remove image' }).click()
    await dialog.getByRole('button', { name: 'Save' }).click()
    await page.reload()
    await expect(avatar(page)).toHaveAccessibleName(/Seeker emblem/)
    expect(JSON.parse((await readKey(page, AVATAR_KEY))!).savedUpload).toBeUndefined()
  })

  test('an SVG is rejected with a clear message and nothing changes', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Change avatar' }).click()
    const dialog = page.getByRole('dialog', { name: 'Choose your avatar' })
    await dialog.locator('input[type="file"]').setInputFiles({
      name: 'logo.svg',
      mimeType: 'image/svg+xml',
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    })
    await expect(dialog.getByRole('alert')).toHaveText('Use a PNG, JPEG or WebP image')
    await expect(dialog.getByRole('radio', { name: 'Your image' })).toHaveCount(0)
  })

  test('when storage is full, the avatar is reset to an emblem with a toast and progress still saves', async ({ page }) => {
    // Simulate a full store for the avatar image only.
    await page.addInitScript((key) => {
      const real = Storage.prototype.setItem
      Storage.prototype.setItem = function (k: string, v: string) {
        if (k === key && v.includes('data:image')) throw new DOMException('full', 'QuotaExceededError')
        return real.call(this, k, v)
      }
    }, AVATAR_KEY)
    await page.goto('/')
    await uploadAndSave(page)
    await expect(page.getByText('Your avatar was reset to an emblem because storage is full.')).toBeVisible()
    await expect(avatar(page)).toHaveAccessibleName(/Seeker emblem/)

    await openTab(page, 'Quests')
    await completeQuest(page, 'Drink a glass of water')
    await waitForRevision(page, 1)
    await page.reload()
    await expect(page.getByText('25 / 500 XP')).toBeVisible()
  })
})
