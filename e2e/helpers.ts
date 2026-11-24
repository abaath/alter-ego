import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

export const GAME_KEY = 'alter-ego:save'
export const AVATAR_KEY = 'alter-ego:avatar'

export async function openTab(page: Page, name: 'Character' | 'Quests' | 'Skills' | 'Achievements') {
  await page.getByRole('tab', { name }).click()
}

export async function completeQuest(page: Page, title: string) {
  await page.getByRole('button', { name: `Complete: ${title}` }).click()
}

/** The value shown next to a stat label on the Character tab, e.g. "Current streak". */
export function stat(page: Page, label: string) {
  return page.locator('dl > div', { has: page.getByText(label, { exact: true }) }).locator('dd')
}

/** Raw stored string for a key (null when absent). */
export function readKey(page: Page, key: string): Promise<string | null> {
  return page.evaluate((k) => localStorage.getItem(k), key)
}

/** Waits until the main save has at least the given revision (the save is debounced by 500 ms). */
export async function waitForRevision(page: Page, revision: number) {
  await expect
    .poll(async () => {
      const raw = await readKey(page, GAME_KEY)
      return raw ? (JSON.parse(raw).revision as number) : 0
    })
    .toBeGreaterThanOrEqual(revision)
}

/** Puts a value into storage before any page script runs (for injected or damaged saves). */
export async function seed(page: Page, values: Record<string, string>) {
  await page.addInitScript((entries) => {
    // Only seed once per test, so a later reload keeps what the app saved.
    if (sessionStorage.getItem('__seeded')) return
    sessionStorage.setItem('__seeded', '1')
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value)
  }, values)
}

/** A real PNG drawn in the page (no image files in the repo). */
export async function makePng(page: Page, size = 128): Promise<Buffer> {
  const base64 = await page.evaluate((s) => {
    const canvas = document.createElement('canvas')
    canvas.width = s
    canvas.height = s
    const context = canvas.getContext('2d')!
    context.fillStyle = 'rgb(139, 92, 246)'
    context.fillRect(0, 0, s, s)
    context.fillStyle = 'rgb(251, 191, 36)'
    context.fillRect(s / 4, s / 4, s / 2, s / 2)
    return canvas.toDataURL('image/png').split(',')[1]
  }, size)
  return Buffer.from(base64, 'base64')
}

/** Minimal valid v1 main save around a few character fields. */
export function savedGame(character: { name?: string; totalXp?: number }, revision = 1): string {
  return JSON.stringify({
    version: 1,
    revision,
    state: {
      character: {
        name: character.name ?? 'AK',
        totalXp: character.totalXp ?? 0,
        attributes: { strength: 10, discipline: 10, confidence: 10, energy: 10, knowledge: 10 },
      },
      quests: [
        { id: 'starter-water', title: 'Drink a glass of water', category: 'health', attribute: 'energy', difficulty: 'easy', kind: 'daily' },
      ],
      log: [],
      unlockedSkills: [],
      achievements: [],
    },
  })
}
