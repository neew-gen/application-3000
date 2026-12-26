import { expect, test, type Page } from '@playwright/test'
import type { Actor } from '../src/app/[lang]/(game)/engine/actors.ts'
import type { Arena } from '../src/app/[lang]/(game)/engine/Arena.ts'
import { PLATFORMS } from '../src/app/[lang]/(game)/engine/config.ts'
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
  await press(page, 'ArrowUp')
  await expect(focused(page)).toContainText('Screening')
  await press(page, 'ArrowRight')
  await expect(focused(page)).toContainText('Interview')
  await press(page, 'ArrowLeft', 'ArrowDown')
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
  await page.getByRole('button', { name: 'Sound is off' }).press('Enter')
  const sound = page.getByRole('checkbox', { name: 'Sound' })
  await expect(sound).toBeFocused()
  await expect(sound).not.toBeChecked()
  await press(page, 'KeyM')
  await expect(sound).toBeChecked()
  await press(page, 'ArrowDown', 'Enter')
  await expect(page.getByRole('checkbox', { name: 'yell at me' })).not.toBeChecked()
  await press(page, 'Escape')
  await expect(sound).toBeHidden()
  await press(page, 'KeyL')
  await expect(page).toHaveURL(/leaderboard/)
  await expect(page.getByRole('region', { name: 'Wins' })).toBeVisible()
  const chosen = page.getByRole('option', { selected: true })
  for (const key of ['Digit1', 'Digit2', 'Digit3']) {
    await press(page, key)
    await expect(chosen).toBeFocused()
    await press(page, 'ArrowDown', 'Enter')
    await expect(chosen).toBeHidden()
  }
  await expect(page.getByRole('combobox')).toContainText(['Offer time in one game', 'Interview', 'All time'])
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
  const list = page.getByRole('combobox')
  const offered = await list.innerText()
  await press(page, 'KeyR')
  await expect(list).not.toHaveText(offered)
  await list.press('Enter')
  const chosen = page.getByRole('option', { selected: true })
  await expect(chosen).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(list).toBeFocused()
  await press(page, 'KeyN')
  const field = page.getByRole('textbox')
  await expect(field).toBeFocused()
  await page.keyboard.type('lcmad 1')
  await expect(field).toHaveValue('lcmad 1')
  await press(page, 'ArrowDown', 'ArrowRight')
  await expect(page.getByRole('button', { name: 'Play' })).toBeFocused()
})

test('the player follows the pointer, runs, jumps up and drops down', async ({ page }) => {
  await press(page, 'Enter')
  await page.waitForFunction(() => window.game.scene.isActive('arena') && (window.game.scene.getScene('arena') as Arena).isRunning)
  const picture = await page.locator('canvas').boundingBox()
  const { x, y, width, height } = picture!
  await page.mouse.click(x + width * 1500 / 1600, y + height * 859 / 900)
  await expect(page.getByRole('dialog')).toBeVisible()
  await press(page, 'Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await press(page, 'Digit1')
  const spamReady = await page.evaluate(() => (window.game.scene.getScene('arena') as Arena).skills.readyShare('spam'))
  expect(spamReady).toBeLessThan(1)

  const lower = PLATFORMS[6]
  const [upper] = PLATFORMS.filter(({ y }) => y === lower.y - 230)
    .sort((one, another) => Math.abs(one.x - lower.x) - Math.abs(another.x - lower.x))
  // Over this place of the lower card there is nothing in the next row.
  const cards = { lower, upper, gap: 1840 }
  const walks = await page.evaluate(({ lower, upper, gap }) => {
    const { game } = window
    const arena = game.scene.getScene('arena') as Arena
    const { player, playerControl } = arena
    game.loop.stop()
    arena.bots.update = () => {}
    arena.bots.addNewcomer = () => {}
    arena.hrBehaviour.update = () => {}
    let now = performance.now()
    const goTo = (target: { x: number, y: number }) => {
      for (let i = 0; i < 180; i++) {
        const { scrollX, scrollY } = arena.cameras.main
        playerControl.mouse.moveTo({ x: target.x - scrollX, y: target.y - scrollY })
        now += 1000 / 60
        game.loop.step(now)
      }
      return { x: Math.abs(player.x - target.x), feet: Math.round(player.feet), isGrounded: player.isGrounded }
    }
    const middleOf = ({ x, y, width }: typeof lower) => ({ x: x + width / 2, y: y - 60 })
    const { x, y } = middleOf(lower)
    player.hitbox.body.reset(x, y - 40)
    const up = goTo(middleOf(upper))
    const down = goTo(middleOf(lower))
    const underGap = goTo({ x: gap, y: lower.y - 290 })
    return { up, down, underGap }
  }, cards)
  expect(walks.up).toEqual({ x: expect.any(Number), feet: cards.upper.y, isGrounded: true })
  expect(walks.down).toEqual({ x: expect.any(Number), feet: cards.lower.y, isGrounded: true })
  expect(walks.underGap).toEqual({ x: expect.any(Number), feet: cards.lower.y, isGrounded: true })
  expect(Math.max(walks.up.x, walks.down.x)).toBeLessThan(80)
})

test('the pointer turns into an arrow while it leads and comes back with the keys', async ({ page }) => {
  await press(page, 'Enter')
  await page.waitForFunction(() => window.game.scene.isActive('arena') && (window.game.scene.getScene('arena') as Arena).isRunning)
  const cursor = () => page.locator('canvas').evaluate(canvas => getComputedStyle(canvas).cursor)
  await page.mouse.move(900, 300)
  await expect.poll(cursor).toBe('none')
  await press(page, 'KeyD')
  await expect.poll(cursor).not.toBe('none')
})

test('the crowd behind the menu does not stop and start again all the time', async ({ page }) => {
  const mostStops = await page.evaluate(() => {
    const { game } = window
    const { crowd } = game.scene.getScene('menu-background') as unknown as { crowd: Actor[] }
    const legs = crowd.map(() => ({ isRunning: false, changedAt: -99, quickChanges: 0 }))
    game.loop.stop()
    let now = performance.now()
    for (let frame = 0; frame < 900; frame++) {
      now += 1000 / 60
      game.loop.step(now)
      crowd.forEach(({ isGrounded, isRunning }, i) => {
        if (!isGrounded || isRunning === legs[i].isRunning) return
        if (frame - legs[i].changedAt < 12) legs[i].quickChanges++
        Object.assign(legs[i], { isRunning, changedAt: frame })
      })
    }
    return Math.max(...legs.map(({ quickChanges }) => quickChanges))
  })
  expect(mostStops).toBeLessThan(12)
})
