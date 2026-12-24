import { expect, type Page } from '@playwright/test'
import type Phaser from 'phaser'
import type { Arena } from '../src/Arena.ts'
import { test } from './silent.ts'

declare global {
  interface Window { game: Phaser.Game, autoplay: (rounds: number) => { winner: string }[], arena: Arena, play: (frames: number, fps?: number, draw?: boolean) => void }
}

/** Starts a round and takes over the clock: play(60) is one second of the game, as fast as the computer can and without drawing. */
const startRound = async (page: Page) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Откликнуться' }).click()
  await page.waitForFunction(() => window.game?.scene.isActive('arena'))
  await page.evaluate(() => {
    window.game.loop.sleep()
    let clock = performance.now() + 1e6
    window.play = (frames, fps = 60, draw = false) => { for (let i = 0; i < frames; i++) window.game[draw ? 'step' : 'headlessStep'](clock += 1000 / fps, 1000 / fps) }
    window.arena = window.game.scene.getScene('arena') as Arena
  })
}

test.beforeEach(({ page }) => startRound(page))

test('a whole round ends with a verdict and starts again', async ({ page }) => {
  await page.evaluate(() => window.autoplay(1))
  await expect(page.locator('#verdict')).toHaveText(/Оффер/)
  await expect(page.locator('#places li').first()).toContainText('последний с оффером')
  await page.getByRole('button', { name: 'Откликнуться ещё раз' }).click()
  await expect(page.locator('#end')).toBeHidden()
  await page.waitForFunction(() => { const { time_, over } = window.game.scene.getScene('arena') as Arena; return !over && time_ < 5 })
})

test('the offer flying to the player at the last moment is a win', async ({ page }) => {
  await page.evaluate(() => {
    const { arena, play } = window
    arena.player.untouchableUntil = Infinity
    arena.player.box.body.reset(300, 1600)
    arena.time_ = 59.9
    arena['enrage'](arena.player)
    play(12)
  })
  await expect(page.locator('#verdict')).toHaveText('Оффер ваш!')
})

for (const keys of [['KeyS'], ['KeyS', 'Space'], ['Space', 'KeyS']]) {
  test(`${keys.join(' + ')} drops through a card`, async ({ page }) => {
    const feet = () => page.evaluate(() => window.arena.player.feet)
    await page.evaluate(() => {
      window.arena['growCrowd'] = () => {}
      window.arena['steerHr'] = () => {}
      window.arena.player.box.body.reset(1390, 1530 - 73)
      window.play(30)
    })
    expect(await feet()).toBeCloseTo(1530, 0)
    for (const key of keys) {
      await page.keyboard.down(key)
      await page.evaluate(() => window.play(2))
    }
    await page.evaluate(() => window.play(60))
    for (const key of keys) await page.keyboard.up(key)
    expect(await feet()).toBeCloseTo(1750, 0)
  })
}

for (const fps of [60, 120, 144]) {
  test(`the runner does not tremble against the camera at ${fps} Hz`, async ({ page }) => {
    const worst = await page.evaluate(fps => {
      const { arena, play } = window, camera = arena.cameras.main, seen: number[] = []
      arena['growCrowd'] = () => {}
      arena['steerHr'] = () => {}
      arena.player.untouchableUntil = Infinity
      arena.player.box.body.reset(1000, 1670)
      arena['keys'].RIGHT.isDown = true
      // The camera moves only when the frame is drawn.
      play(fps, fps, true)
      for (let i = 0; i < fps / 2; i++) {
        play(1, fps, true)
        seen.push(arena.player['parts'].body.x - camera.scrollX)
      }
      return Math.max(...seen.slice(1).map((x, i) => Math.abs(x - seen[i])))
    }, fps)
    expect(worst).toBeLessThan(1)
  })
}

test('tests are silent', async ({ page }) => {
  expect(await page.evaluate(async () => { const context = new AudioContext(); await context.resume(); return context.state })).toBe('suspended')
})

test('a new level stops the time, the text is not selected, a key takes a card', async ({ page }) => {
  await page.evaluate(() => { while (!window.arena.choices.length) window.arena['gainExperience'](window.arena.player) })
  await expect(page.locator('#upgrades button')).toHaveCount(3)
  await page.locator('#level-title').click({ clickCount: 3 })
  expect(await page.evaluate(() => getSelection()!.toString())).toBe('')
  const before = await page.evaluate(() => { const was = window.arena.time_; window.play(30); return [was, window.arena.time_] })
  expect(before[1]).toBe(before[0])
  await page.waitForTimeout(500)
  await page.keyboard.press('2')
  await expect(page.locator('#level')).toBeHidden()
  expect(await page.evaluate(() => { window.play(30); return [window.arena.time_ > 0, window.arena.player.taken.size] })).toEqual([true, 1])
  expect(await page.evaluate(() => window.arena.time_)).toBeGreaterThan(before[1])
})

test('the windows work from the keyboard', async ({ page }) => {
  await page.evaluate(() => { while (!window.arena.choices.length) window.arena['gainExperience'](window.arena.player) })
  await page.waitForTimeout(500)
  await page.locator('#upgrades button').first().focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#level')).toBeHidden()
  await page.evaluate(() => { window.arena.time_ = 59.9; window.play(12) })
  await page.getByRole('button', { name: 'Откликнуться ещё раз' }).focus()
  await page.keyboard.press('Space')
  await expect(page.locator('#end')).toBeHidden()
})

test('with the offer in a far corner the player is stormed', async ({ page }) => {
  const mad = await page.evaluate(() => {
    const { arena, play } = window
    arena.player.untouchableUntil = Infinity
    while (arena.time_ < 25) play(1)
    arena['give'](arena.player)
    arena.player.untouchableUntil = Infinity
    arena.player.box.body.reset(4400, 1450)
    play(200)
    return arena.bots.filter(bot => bot.furious).length
  })
  expect(mad).toBeGreaterThan(3)
})

test('with the offer Q and E protect, and the shield sends words back', async ({ page }) => {
  const result = await page.evaluate(() => {
    const { arena, play } = window, { player, hr } = arena
    arena['growCrowd'] = () => {}
    play(150)
    arena['give'](player)
    player.untouchableUntil = 0
    arena.useSkill('Q')
    const health = player.health
    player.box.body.reset(1390, 1670)
    hr.box.body.reset(1700, 1670)
    arena['shoot'](hr, player, 400, 'Отказ')
    const shot = arena['shots'].at(-1)!
    play(60)
    const bounced = shot.from === player, x = player.x
    arena.useSkill('E')
    return { lost: health - player.health, bounced, moved: Math.abs(player.x - x) > 500 }
  })
  expect(result).toEqual({ lost: 0, bounced: true, moved: true })
})

test('the second burnout makes the player red', async ({ page }) => {
  const red = await page.evaluate(() => [1, 2].map(() => {
    window.arena['burn'](window.arena.player, window.arena.hr)
    window.play(100)
    return window.arena.player.furious
  }))
  expect(red).toEqual([false, true])
})
