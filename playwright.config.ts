import { defineConfig, devices } from '@playwright/test'

/** The dev server has window.game, so tests can set up a scene. The built game is checked separately, as players get it. */
const DEV = 'http://localhost:5190', BUILT = 'http://localhost:5191'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  use: { baseURL: DEV },
  webServer: [
    { command: 'npm run dev', url: `${DEV}/ru/`, reuseExistingServer: true },
    { command: 'npm run play', url: `${BUILT}/ru/`, timeout: 120_000, reuseExistingServer: true },
  ],
  projects: [
    { name: 'built', testMatch: 'built.spec.ts', use: { ...devices['Desktop Chrome'], baseURL: BUILT } },
    { name: 'chrome', testIgnore: 'built.spec.ts', use: devices['Desktop Chrome'] },
    { name: 'firefox', testIgnore: 'built.spec.ts', use: devices['Desktop Firefox'] },
    { name: 'safari', testIgnore: 'built.spec.ts', use: devices['Desktop Safari'] },
  ],
})
