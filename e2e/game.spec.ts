import { expect, type Page } from '@playwright/test'
import type Phaser from 'phaser'
import type { Arena } from '../src/app/[lang]/(game)/engine/Arena.ts'
import type { IRoundLog } from '../src/app/[lang]/(game)/engine/recorder.ts'
import { test } from './silent.ts'

declare global {
  interface Window { game: Phaser.Game, autoplay: (rounds: number) => { winner: string }[], arena: Arena, play: (frames: number, fps?: number, draw?: boolean) => void }
}

const startRound = async (page: Page) => {
  await page.goto('/ru/')
  await page.getByRole('button', { name: 'Откликнуться' }).click()
  await page.waitForFunction(() => window.game?.scene.isActive('arena'))
  await page.evaluate(() => {
    window.game.loop.sleep()
    let clock = performance.now() + 1e6
    window.play = (frames, fps = 60, draw = false) => { for (let i = 0; i < frames; i++) window.game[draw ? 'step' : 'headlessStep'](clock += 1000 / fps, 1000 / fps) }
    window.arena = window.game.scene.getScene('arena') as Arena
  })
}

const levelWindow = (page: Page) => page.getByRole('dialog', { name: /^Уровень/ })
const endWindow = (page: Page) => page.getByRole('dialog', { name: /^Оффер/ })

test.beforeEach(({ page }) => startRound(page))

test('a whole round ends with a verdict and starts again', async ({ page }) => {
  await page.evaluate(() => window.autoplay(1))
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText(/Оффер/)
  await expect(page.getByRole('dialog').getByRole('listitem').first()).toContainText('последний с оффером')
  await page.getByRole('button', { name: 'Откликнуться ещё раз' }).click()
  await expect(endWindow(page)).toBeHidden()
  await page.waitForFunction(() => { const { elapsedSeconds, isOver } = window.game.scene.getScene('arena') as Arena; return !isOver && elapsedSeconds < 5 })
})

test('the offer flying to the player at the last moment is a win', async ({ page }) => {
  await page.evaluate(() => {
    const { arena, play } = window
    arena.player.untouchableUntil = Infinity
    arena.player.hitbox.body.reset(300, 1600)
    arena.elapsedSeconds = 59.9
    arena.hrBehaviour.losePatience(arena.player)
    play(12)
  })
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('Оффер ваш!')
})

for (const keys of [['KeyS'], ['KeyS', 'Space'], ['Space', 'KeyS']]) {
  test(`${keys.join(' + ')} drops through a card`, async ({ page }) => {
    const feet = () => page.evaluate(() => window.arena.player.feet)
    await page.evaluate(() => {
      window.arena.bots.addNewcomer = () => {}
      window.arena.hrBehaviour.update = () => {}
      window.arena.player.hitbox.body.reset(1390, 1530 - 73)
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
      arena.bots.addNewcomer = () => {}
      arena.hrBehaviour.update = () => {}
      arena.player.untouchableUntil = Infinity
      arena.player.hitbox.body.reset(1000, 1670)
      arena.playerControl.keys.RIGHT.isDown = true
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
  await page.evaluate(() => { while (!window.arena.levels.choices.length) window.arena.levels.gainExperience(window.arena.player) })
  await expect(levelWindow(page).getByRole('button')).toHaveCount(3)
  await levelWindow(page).getByRole('heading').click({ clickCount: 3 })
  expect(await page.evaluate(() => getSelection()!.toString())).toBe('')
  const before = await page.evaluate(() => { const was = window.arena.elapsedSeconds; window.play(30); return [was, window.arena.elapsedSeconds] })
  expect(before[1]).toBe(before[0])
  await page.waitForTimeout(500)
  await page.keyboard.press('2')
  await expect(levelWindow(page)).toBeHidden()
  expect(await page.evaluate(() => { window.play(30); return [window.arena.elapsedSeconds > 0, window.arena.player.takenUpgrades.size] })).toEqual([true, 1])
  expect(await page.evaluate(() => window.arena.elapsedSeconds)).toBeGreaterThan(before[1])
})

test('the windows work from the keyboard', async ({ page }) => {
  await page.evaluate(() => { while (!window.arena.levels.choices.length) window.arena.levels.gainExperience(window.arena.player) })
  await page.waitForTimeout(500)
  await levelWindow(page).getByRole('button').first().focus()
  await page.keyboard.press('Enter')
  await expect(levelWindow(page)).toBeHidden()
  await page.evaluate(() => { window.arena.elapsedSeconds = 59.9; window.play(12) })
  await page.getByRole('button', { name: 'Откликнуться ещё раз' }).focus()
  await page.keyboard.press('Space')
  await expect(endWindow(page)).toBeHidden()
})

test('the crowd goes mad at the player with the offer, even in a far corner, and calms down without it', async ({ page }) => {
  const mad = await page.evaluate(() => {
    const { arena, play } = window
    arena.player.untouchableUntil = Infinity
    arena.levels.gainExperience = () => {}
    while (arena.elapsedSeconds < 25) play(1)
    arena.offer.giveTo(arena.player)
    arena.player.untouchableUntil = Infinity
    arena.player.hitbox.body.reset(4400, 1450)
    const furious = () => arena.bots.list.filter(bot => bot.isFurious && !bot.isBurnt).length
    play(90)
    const before = furious()
    play(60)
    const after = furious()
    arena.offer.giveTo(arena.hr)
    play(2)
    return [before, after, furious()]
  })
  expect(mad[0]).toBe(0)
  expect(mad[1]).toBeGreaterThan(3)
  expect(mad[2]).toBe(0)
})

test('the offer in hand teaches the player and a bot, but not the HR', async ({ page }) => {
  const learnt = await page.evaluate(() => {
    const { arena, play } = window
    play(360)
    arena.bots.addNewcomer = () => {}
    arena.shots.update = () => {}
    return [arena.player, arena.bots.list[0], arena.hr].map(one => {
      arena.offer.giveTo(one)
      const before = one.experience
      play(60)
      return one.experience - before
    })
  })
  expect(learnt[0]).toBeCloseTo(0.25, 1)
  expect(learnt[1]).toBeCloseTo(0.25, 1)
  expect(learnt[2]).toBe(0)
})

test('the longer the offer is held, the harder everybody hits: losing it for a moment does not help, a break does', async ({ page }) => {
  const lost = await page.evaluate(() => {
    const { arena, play } = window, { player, hr } = arena
    arena.bots.addNewcomer = () => {}
    arena.hrBehaviour.update = () => {}
    const hit = () => {
      player.health = player.maxHealth
      player.untouchableUntil = 0
      arena.shots.hit({ from: hr, damage: 1, velocityX: 1 }, player)
      return player.maxHealth - player.health
    }
    const before = hit()
    arena.offer.giveTo(player)
    const fresh = hit()
    player.untouchableUntil = Infinity
    arena.levels.gainExperience = () => {}
    play(60 * 9)
    const envied = hit()
    arena.offer.giveTo(hr)
    arena.offer.giveTo(player)
    const again = hit()
    arena.offer.giveTo(hr)
    player.untouchableUntil = Infinity
    play(60 * 8)
    arena.offer.giveTo(player)
    return [before, fresh, envied, again, hit()]
  })
  expect(lost).toEqual([1, 1, 2, 2, 1])
})

test('E finds the new owner when the offer changes hands on the way', async ({ page }) => {
  const near = await page.evaluate(() => {
    const { arena, play } = window, { player, hr } = arena
    player.untouchableUntil = Infinity
    play(420)
    arena.bots.addNewcomer = () => {}
    arena.shots.update = () => {}
    const [first, second] = arena.bots.list.filter(bot => !bot.isBurnt)
    arena.offer.giveTo(first)
    arena.skills.use('E')
    play(5)
    arena.shots.burnOut(first, hr)
    arena.offer.giveTo(second)
    play(20)
    return Math.hypot(player.x - second.x, player.y - second.y)
  })
  expect(near).toBeLessThan(260)
})

test('a round leaves a log, an abandoned one too', async ({ page }) => {
  const logs = await page.evaluate(() => {
    const { game, arena, play } = window, logs: IRoundLog[] = []
    game.events.on('round-log', (log: IRoundLog) => logs.push(structuredClone(log)))
    play(300)
    arena.offer.giveTo(arena.player)
    play(60)
    arena.leave()
    arena.leave()
    window.autoplay(1)
    return logs
  })
  expect(logs.map(({ outcome }) => outcome)).toEqual(['left', 'finished'])
  expect(logs[0].held).toBeGreaterThan(0.5)
  expect(logs[0].events).toContainEqual([expect.any(Number), 'offer', { to: 'Вы' }])
  expect(logs[1].events.filter(([, what]) => what === 'state').length).toBeGreaterThan(55)
})

test('with the offer Q and E protect, and the shield sends words back', async ({ page }) => {
  const result = await page.evaluate(() => {
    const { arena, play } = window, { player, hr } = arena
    arena.bots.addNewcomer = () => {}
    play(150)
    arena.offer.giveTo(player)
    player.untouchableUntil = 0
    arena.skills.use('Q')
    const health = player.health
    player.hitbox.body.reset(1390, 1670)
    hr.hitbox.body.reset(1700, 1670)
    arena.shots.throwWord({ from: hr, to: player, speed: 400 }, 'Отказ')
    const shot = arena.shots.list.at(-1)!
    play(60)
    const bounced = shot.from === player, x = player.x
    arena.skills.use('E')
    return { lost: health - player.health, bounced, moved: Math.abs(player.x - x) > 500 }
  })
  expect(result).toEqual({ lost: 0, bounced: true, moved: true })
})

for (const [name, runs, lost] of [['hits whoever stands still', false, 1], ['misses whoever runs away', true, 0]] as const) {
  test(`the test task of the HR ${name}`, async ({ page }) => {
    const result = await page.evaluate(runs => {
      const { arena, play } = window, { player, hr } = arena
      arena.bots.addNewcomer = () => {}
      arena.shots.throwVolley = () => {}
      play(150)
      player.hitbox.body.reset(1390, 1670)
      hr.hitbox.body.reset(1800, 1670)
      arena.offer.giveTo(player)
      player.untouchableUntil = 0
      play(2)
      const given = arena.hrBehaviour.testTasks.length
      arena.playerControl.keys.LEFT.isDown = runs
      play(70)
      return { given, lost: player.maxHealth - player.health, left: arena.hrBehaviour.testTasks.length }
    }, runs)
    expect(result).toEqual({ given: 1, lost, left: 0 })
  })
}

test('the HR with the offer hides behind filters, then ignores everybody and is gone', async ({ page }) => {
  const result = await page.evaluate(() => {
    const { arena, play } = window, { player, hr } = arena
    arena.bots.addNewcomer = () => {}
    play(240)
    hr.health = Math.floor(hr.maxHealth * 0.6)
    play(1)
    const shield = hr.shieldUntil > arena.elapsedSeconds
    const x = hr.x, y = hr.y
    hr.health = Math.floor(hr.maxHealth * 0.3)
    play(1)
    return { shield, moved: Math.hypot(hr.x - x, hr.y - y) > 500, away: Math.hypot(hr.x - player.x, hr.y - player.y) > 500, holds: arena.offer.isHeldBy(hr) }
  })
  expect(result).toEqual({ shield: true, moved: true, away: true, holds: true })
})

test('the second burnout makes the player red', async ({ page }) => {
  const red = await page.evaluate(() => [1, 2].map(() => {
    window.arena.shots.burnOut(window.arena.player, window.arena.hr)
    window.play(100)
    return window.arena.player.isFurious
  }))
  expect(red).toEqual([false, true])
})

const isPaused = (page: Page) => page.evaluate(() => { const was = window.arena.elapsedSeconds; window.play(30); return window.arena.elapsedSeconds === was })

test('keys pressed together with Cmd, Alt or Shift stay in the game', async ({ page }) => {
  await page.evaluate(() => window.addEventListener('keydown', event => { document.body.dataset.blocked = `${document.body.dataset.blocked ?? ''}${event.defaultPrevented ? 1 : 0}` }))
  for (const key of ['Meta+ArrowLeft', 'Alt+ArrowLeft', 'Meta+KeyD', 'Control+KeyS', 'Shift+Space', 'Tab']) {
    await page.evaluate(() => { document.body.dataset.blocked = '' })
    await page.keyboard.press(key)
    expect(await page.evaluate(() => document.body.dataset.blocked!.at(-1)), key).toBe('1')
  }
})

test('the player still runs while Shift is held', async ({ page }) => {
  await page.keyboard.down('Shift')
  await page.keyboard.down('KeyD')
  const moved = await page.evaluate(() => { const { x } = window.arena.player; window.play(20); return window.arena.player.x - x })
  expect(moved).toBeGreaterThan(50)
})

test('leaving the page asks first, but only during a round', async ({ page }) => {
  const asks = () => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))
  expect(await asks()).toBe(true)
  await page.evaluate(() => { window.arena.elapsedSeconds = 59.9; window.play(12) })
  await expect(endWindow(page)).toBeVisible()
  expect(await asks()).toBe(false)
})

test('a lost focus pauses the round, the button goes on', async ({ page }) => {
  expect(await isPaused(page)).toBe(false)
  await page.evaluate(() => { window.dispatchEvent(new Event('blur')) })
  await expect(page.getByRole('heading', { name: 'Пауза' })).toBeVisible()
  expect(await isPaused(page)).toBe(true)
  await page.getByRole('button', { name: 'Продолжить' }).click()
  await expect(page.getByRole('dialog', { name: 'Пауза' })).toBeHidden()
  expect(await isPaused(page)).toBe(false)
})

test('Esc pauses and goes on, and does not touch the choice of an upgrade', async ({ page }) => {
  const escape = async () => { await page.keyboard.press('Escape'); await page.evaluate(() => window.play(1)) }
  await escape()
  await expect(page.getByRole('dialog', { name: 'Пауза' })).toBeVisible()
  expect(await isPaused(page)).toBe(true)
  await escape()
  await expect(page.getByRole('dialog', { name: 'Пауза' })).toBeHidden()
  await page.evaluate(() => { while (!window.arena.levels.choices.length) window.arena.levels.gainExperience(window.arena.player) })
  await escape()
  await expect(page.getByRole('dialog', { name: 'Пауза' })).toBeHidden()
  await expect(levelWindow(page)).toBeVisible()
})

test('a round can be started again from the pause', async ({ page }) => {
  await page.evaluate(() => { window.play(300); window.dispatchEvent(new Event('blur')) })
  await page.getByRole('button', { name: 'Начать заново' }).click()
  await page.evaluate(() => window.play(2))
  await expect(page.getByRole('dialog', { name: 'Пауза' })).toBeHidden()
  expect(await page.evaluate(() => window.arena.elapsedSeconds)).toBeLessThan(1)
  expect(await isPaused(page)).toBe(false)
})
