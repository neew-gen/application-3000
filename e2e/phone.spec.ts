import { expect, test as base, type Page } from '@playwright/test'
import type { Arena } from '../src/app/[lang]/(game)/engine/Arena.ts'
import { beginWithHr } from './beginWithHr.ts'
import { playWithoutDatabase } from './withoutDatabase.ts'

const SIDEWAYS = { width: 844, height: 390 }
const UPRIGHT = { width: 390, height: 844 }
const SIZES = [SIDEWAYS, { width: 667, height: 331 }, { width: 932, height: 430 }, { width: 1180, height: 820 }]
type TFinger = [id: number, x: number, y: number]

const test = base.extend({
  page: async ({ browser, browserName }, use) => {
    base.skip(browserName === 'firefox', 'Playwright has no phones in Firefox')
    const context = await browser.newContext({ viewport: SIDEWAYS, screen: SIDEWAYS, isMobile: true, hasTouch: true, baseURL: 'http://localhost:5190' })
    const page = await context.newPage()
    await playWithoutDatabase(page)
    await use(page)
    await context.close()
  },
})

const startRound = async (page: Page) => {
  await page.goto('/ru/')
  await beginWithHr(page)
  await page.getByRole('button', { name: 'Откликнуться' }).tap()
  await expect(page.getByTestId('joystick')).toBeVisible()
  await page.evaluate(() => {
    window.game.loop.sleep()
    let clock = performance.now() + 1e6
    window.play = (frames, fps = 60, draw = false) => { for (let i = 0; i < frames; i++) window.game[draw ? 'step' : 'headlessStep'](clock += 1000 / fps, 1000 / fps) }
    window.arena = window.game.scene.getScene('arena') as Arena
    window.arena.bots.addNewcomer = () => {}
    window.arena.hrBehaviour.update = () => {}
    window.play(30)
  })
}

/** Real fingers, several at once. Only Chrome lets a test do it. */
const makeFingers = async (page: Page) => {
  const devTools = await page.context().newCDPSession(page)
  const send = async (type: 'touchStart' | 'touchMove' | 'touchEnd', fingers: TFinger[]) => {
    await devTools.send('Input.dispatchTouchEvent', { type, touchPoints: fingers.map(([id, x, y]) => ({ id, x, y })) })
    // The browser joins the moves of one frame into one.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  }
  return { press: (...all: TFinger[]) => send('touchStart', all), move: (...all: TFinger[]) => send('touchMove', all), release: (...lifted: TFinger[]) => send('touchEnd', lifted) }
}
const middleOf = async (page: Page, name: string) => {
  const { x, y, width, height } = (await page.getByRole('button', { name }).boundingBox())!
  return [x + width / 2, y + height / 2] as const
}
const touchState = (page: Page) => page.evaluate(() => window.arena.playerControl.touch)

test.describe('with fingers', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'only Chrome has several fingers in tests')
  test.beforeEach(({ page }) => startRound(page))

  test('the stick runs both ways and stops', async ({ page }) => {
    const fingers = await makeFingers(page)
    const moved = () => page.evaluate(() => { const { x } = window.arena.player; window.play(20); return window.arena.player.x - x })
    await fingers.press([1, 150, 250])
    expect(await moved()).toBeCloseTo(0, 0)
    await fingers.move([1, 200, 250])
    expect(await moved()).toBeGreaterThan(80)
    await fingers.move([1, 100, 250])
    expect(await moved()).toBeLessThan(-80)
    await fingers.release()
    await page.evaluate(() => window.play(5))
    expect(await moved()).toBeCloseTo(0, 0)
  })

  test('one thumb runs while the other jumps twice, not three times', async ({ page }) => {
    const fingers = await makeFingers(page), [x, y] = await middleOf(page, 'Прыжок')
    await page.evaluate(() => {
      const { player } = window.arena, jump = player.jump.bind(player)
      document.body.dataset.jumps = '0'
      player.jump = () => { const isJump = jump(); if (isJump) document.body.dataset.jumps = String(Number(document.body.dataset.jumps) + 1); return isJump }
    })
    await fingers.press([1, 150, 250])
    await fingers.move([1, 200, 250])
    for (const expected of [1, 2, 2]) {
      await fingers.press([1, 200, 250], [2, x, y])
      const seen = await page.evaluate(() => { const { player } = window.arena, { x } = player; window.play(6); return { jumps: Number(document.body.dataset.jumps), moved: player.x - x } })
      expect(seen.jumps).toBe(expected)
      expect(seen.moved).toBeGreaterThan(20)
      await fingers.release([2, x, y])
      expect(await touchState(page)).toEqual({ side: 1, isDown: false })
    }
  })

  test('the stick down drops through a card', async ({ page }) => {
    const fingers = await makeFingers(page)
    await page.evaluate(() => { window.arena.player.hitbox.body.reset(1390, 1530 - 73); window.play(30) })
    await fingers.press([1, 150, 250])
    await fingers.move([1, 150, 305])
    await page.evaluate(() => window.play(60))
    expect(await page.evaluate(() => window.arena.player.feet)).toBeCloseTo(1750, 0)
  })

  test('a window takes the thumbs off, the round goes on without a stuck stick', async ({ page }) => {
    const fingers = await makeFingers(page)
    await fingers.press([1, 150, 250])
    await fingers.move([1, 200, 250])
    await page.evaluate(() => window.arena.pause())
    await expect(page.getByTestId('joystick')).toBeHidden()
    await fingers.release()
    await page.getByRole('button', { name: 'Продолжить' }).tap()
    await expect(page.getByTestId('joystick')).toBeVisible()
    expect(await touchState(page)).toEqual({ side: 0, isDown: false })
  })
})

test('the skills are pressed with a thumb and change with the offer', async ({ page }) => {
  await startRound(page)
  await page.getByRole('button', { name: 'Нейронка' }).tap()
  expect(await page.evaluate(() => window.arena.skills.readyShare('spam'))).toBeLessThan(0.1)
  await page.evaluate(() => { window.arena.offer.giveTo(window.arena.player); window.play(1) })
  await expect(page.getByRole('button', { name: 'Нейронка' })).toBeHidden()
  await page.getByRole('button', { name: 'Больничный' }).tap()
  expect(await page.evaluate(() => window.arena.player.shieldUntil > window.arena.elapsedSeconds)).toBe(true)
  await expect(page.getByRole('button', { name: 'Релокация' })).toBeVisible()
})

test('turning the phone upright pauses the round, turning it back goes on', async ({ page }) => {
  // A test cannot resize a full screen.
  await page.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('no full screen')) })
  await startRound(page)
  await page.setViewportSize(UPRIGHT)
  await expect(page.getByRole('dialog', { name: 'Поверните телефон' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.arena.isPaused)).toBe(true)
  await page.setViewportSize(SIDEWAYS)
  await expect(page.getByRole('dialog', { name: 'Поверните телефон' })).toBeHidden()
  await page.getByRole('button', { name: 'Продолжить' }).tap()
  expect(await page.evaluate(() => window.arena.isPaused)).toBe(false)
})

test('a page opened upright plays after the turn, the picture fills the screen', async ({ page }) => {
  await page.setViewportSize(UPRIGHT)
  await page.goto('/ru/')
  await expect(page.getByRole('dialog', { name: 'Поверните телефон' })).toBeVisible()
  await page.setViewportSize(SIDEWAYS)
  await startRound(page)
  await expect.poll(async () => (await page.locator('canvas').boundingBox())!.width).toBeGreaterThan(SIDEWAYS.width * 0.97)
})

for (const size of SIZES) {
  test(`every button is on the screen and none covers another: ${size.width}×${size.height}`, async ({ page }) => {
    await page.setViewportSize(size)
    await startRound(page)
    const boxes = await Promise.all((await page.getByRole('button').all()).map(async button => (await button.boundingBox())!))
    expect(boxes).toHaveLength(4)
    for (const { x, y, width, height } of boxes) {
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(44)
      expect(x >= size.width * 0.45 && y >= 0 && x + width <= size.width && y + height <= size.height).toBe(true)
    }
    // The buttons are round: the distance between the middles decides.
    boxes.forEach((first, i) => boxes.slice(i + 1).forEach(second => {
      const between = Math.hypot(first.x + first.width / 2 - second.x - second.width / 2, first.y + first.height / 2 - second.y - second.height / 2)
      expect(between).toBeGreaterThanOrEqual((first.width + second.width) / 2)
    }))
  })
}

test('the player at the edge of the map is not under the thumbs', async ({ page }) => {
  await startRound(page)
  const share = await page.evaluate(() => {
    const { player, cameras } = window.arena
    return [100, 4700].map(x => {
      player.hitbox.body.reset(x, 1677)
      window.play(120, 60, true)
      return [(player.x - cameras.main.scrollX) / 1600, (player.y - cameras.main.scrollY) / window.game.scale.height]
    })
  })
  expect(share[0][0]).toBeGreaterThan(0.25)
  expect(share[1][0]).toBeLessThan(0.75)
  expect(Math.max(share[0][1], share[1][1])).toBeLessThan(0.72)
})

test('a whole round on a phone is saved as played on a phone', async ({ page }) => {
  const started = page.waitForRequest(request => request.url().endsWith('/start_round') && request.method() === 'POST')
  await startRound(page)
  expect((await started).postDataJSON()).toEqual({ language: 'ru', device: 'phone' })
  await page.evaluate(() => { window.arena.elapsedSeconds = 89.9; window.play(12) })
  await expect(page.getByRole('dialog', { name: /^Оффер/ })).toBeVisible()
  await expect(page.getByTestId('joystick')).toBeHidden()
  await page.getByRole('button', { name: 'Откликнуться ещё раз' }).tap()
  await expect(page.getByRole('button', { name: 'Прыжок' })).toBeVisible()
})

test('the controls window tells about the fingers, not the keys', async ({ page }) => {
  await page.goto('/ru/')
  await page.getByRole('button', { name: 'Управление' }).tap()
  const controls = page.getByRole('dialog', { name: 'Управление' })
  await expect(controls.getByText('«Прыжок»')).toBeVisible()
  await expect(controls.getByText('Пробел')).toBeHidden()
})

test('the picture fills what the bars of the browser leave', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 340 })
  await startRound(page)
  const { width, height } = (await page.locator('canvas').boundingBox())!
  expect(width).toBeGreaterThan(840)
  expect(height).toBeGreaterThan(336)
})

test('where a page cannot fill the screen, the button tells what to do', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(document, 'fullscreenEnabled', { value: false }) })
  await page.goto('/ru/')
  await page.getByRole('button', { name: 'На весь экран' }).tap()
  const help = page.getByRole('dialog', { name: 'На весь экран' })
  await expect(help.getByRole('listitem')).toHaveCount(3)
  await help.getByRole('button', { name: 'Понятно' }).tap()
  await expect(help).toBeHidden()
})

test('the applications fly by themselves at the closest rival, and nowhere without rivals', async ({ page }) => {
  await startRound(page)
  const [alone, near] = await page.evaluate(() => {
    const { arena, play } = window, { player, hr, shots } = arena
    const own = () => shots.list.filter(({ from }) => from === player)
    hr.hitbox.body.reset(4400, 1677)
    player.hitbox.body.reset(1390, 1677)
    play(150)
    const alone = own().length
    hr.hitbox.body.reset(1000, 1677)
    play(25)
    return [alone, own().map(({ velocityX }) => Math.sign(velocityX))]
  })
  expect(alone).toBe(0)
  expect(near).toContain(-1)
  expect(near).not.toContain(1)
})
