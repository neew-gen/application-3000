import type { Page } from '@playwright/test'
import type { Arena } from '../src/app/[lang]/(game)/engine/Arena.ts'

/** A round begins in one of three ways, a test needs always the same one. */
export const beginWithHr = async (page: Page) => {
  await page.waitForFunction(() => window.game?.scene.getScene('arena'))
  await page.evaluate(() => { (window.game.scene.getScene('arena') as Arena).opening = 'hr' })
}
