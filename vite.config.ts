import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    // Force one time zone so date and daylight-saving tests give the same result on any machine.
    env: { TZ: 'America/Los_Angeles' },
    // Playwright end-to-end tests run with `npm run test:e2e`, not with Vitest.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
})
