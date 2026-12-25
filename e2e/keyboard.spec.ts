import { expect, test, type Page } from '@playwright/test'
import type { Arena } from '../src/app/[lang]/(game)/engine/Arena.ts'
import { playWithoutDatabase } from './withoutDatabase.ts'
import { waitForMenu } from './waitForMenu.ts'

const focused = (page: Page) => page.locator(':focus')
const press = async (page: Page, ...keys: string[]) => { for (const key of keys) await page.keyboard.press(key) }
const arena = (page: Page, change: string) => page.evaluate(change => {
  const arena = window.game.scene.getScene('arena') as Arena
  if (change === 'level') arena.levels.gainExperience(arena.player, 2)
  if (change === 'end') arena.elapsedSeconds = 89.9
  return arena.isRunning
}, change)

test.beforeEach(async ({ page }) => {
  await playWithoutDatabase(page)
  await page.goto('/en/')
  await waitForMenu(page)
})

test('the arrows walk through the menu and come back to the button that opened a window', async ({ page }) => {
  await press(page, 'ArrowDown')
  await expect(focused(page)).toContainText('Apply')
  await press(page, 'ArrowDown', 'ArrowRight')
  await expect(focused(page)).toContainText('Combos')
  await press(page, 'Enter')
  await expect(page.getByRole('dialog', { name: 'Combos' })).toBeVisible()
  await press(page, 'Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await press(page, 'ArrowRight')
  await expect(focused(page)).toContainText('Combos')
  await press(page, 'KeyD')
  await expect(focused(page)).toContainText('Controls')
})

test('the hotkeys of the menu and the leaderboard', async ({ page }) => {
  await press(page, 'KeyH')
  await expect(page.getByRole('dialog', { name: 'Controls' })).toBeVisible()
  await press(page, 'KeyC')
  await expect(page.getByRole('dialog', { name: 'Combos' })).toBeHidden()
  await press(page, 'Escape', 'KeyM')
  await expect(page.getByRole('switch')).not.toBeChecked()
  await press(page, 'KeyL')
  await expect(page).toHaveURL(/leaderboard/)
  await expect(page.getByRole('region', { name: 'Wins' })).toBeVisible()
  await press(page, 'Digit3', 'Digit6')
  await expect(page.getByRole('button', { pressed: true })).toContainText(['Burnt out', 'All time'])
  await press(page, 'Escape')
  await expect(page).toHaveURL(/\/en\/$/)
})

test('a whole round from the first button to the menu without a mouse', async ({ page }) => {
  await press(page, 'Enter')
  await page.waitForFunction(() => window.game.scene.isActive('arena'))
  await press(page, 'Escape')
  const pause = page.getByRole('dialog', { name: 'Pause' })
  await expect(pause).toBeVisible()
  await press(page, 'KeyC')
  await expect(page.getByRole('dialog', { name: 'Combos' })).toBeVisible()
  await press(page, 'Escape')
  await expect(pause).toBeVisible()
  await press(page, 'Escape')
  await expect(pause).toBeHidden()
  expect(await arena(page, '')).toBe(true)

  await arena(page, 'level')
  const cards = page.getByRole('dialog').getByRole('button')
  await expect(cards).toHaveCount(3)
  // The first moment the cards do not listen: the player is still fighting.
  await page.waitForTimeout(500)
  await press(page, 'ArrowRight', 'ArrowRight')
  await expect(cards.nth(1)).toBeFocused()
  await press(page, 'Space')
  await expect(cards).toHaveCount(3)
  await press(page, 'Enter')
  await expect(page.getByRole('dialog')).toBeHidden()

  await arena(page, 'end')
  await expect(page.getByRole('button', { name: 'Apply again' })).toBeVisible()
  await press(page, 'ArrowLeft', 'Space')
  await expect(page.getByRole('button', { name: 'Apply again' })).toBeFocused()
  await press(page, 'KeyX')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('letters go into the nickname, not to the hotkeys', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('nickname'))
  await page.reload()
  await waitForMenu(page)
  await press(page, 'Enter')
  const field = page.getByRole('textbox')
  await expect(field).toBeFocused()
  await page.keyboard.type('lcmad 1')
  await expect(field).toHaveValue('lcmad 1')
  await press(page, 'ArrowDown')
  await expect(page.getByRole('button', { name: 'Play' })).toBeFocused()
})
