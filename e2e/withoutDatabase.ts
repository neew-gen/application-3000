import type { Page } from '@playwright/test'

/** A player who already has a nickname, and a database that answers nothing useful: the fight must not need it. */
export const playWithoutDatabase = async (page: Page) => {
  await page.route('http://127.0.0.1:54321/**', route => route.fulfill({ json: [] }))
  await page.addInitScript(() => localStorage.setItem('nickname', 'Tester'))
}
