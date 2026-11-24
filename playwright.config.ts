import { defineConfig, devices } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

// Keep Playwright's temporary browser profiles inside the project (git-ignored) instead of the
// system temp folder. Workers inherit this environment variable.
const tmp = resolve(import.meta.dirname, 'node_modules/.cache/e2e-tmp')
mkdirSync(tmp, { recursive: true })
process.env.TMPDIR = tmp

const PORT = 4199

/**
 * End-to-end tests against the production build (vite build + vite preview).
 * Uses the Google Chrome already installed on this machine (channel: 'chrome'): no browser download.
 */
export default defineConfig({
  testDir: 'e2e',
  reporter: 'list',
  workers: 2,
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome',
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
  projects: [
    {
      name: 'desktop',
      testIgnore: /mobile\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
    {
      // Roadmap mobile check: 375 x 812 with touch, using Chrome's mobile emulation.
      name: 'mobile-375',
      testMatch: /mobile\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 3,
      },
    },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
