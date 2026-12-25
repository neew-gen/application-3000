import { expect, test, type Page } from '@playwright/test'
import type { Arena } from '../src/app/[lang]/(game)/engine/Arena.ts'
import { playWithoutDatabase } from './withoutDatabase.ts'
import { waitForMenu } from './waitForMenu.ts'

const DATABASE = 'http://127.0.0.1:54321'
const randomNickname = () => `t${Math.random().toString(36).slice(2, 12)}`

const openNicknameWindow = async (page: Page) => {
  await page.goto('/en/')
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page.getByRole('dialog', { name: 'What should we call you?' })).toBeVisible()
}
const enterNickname = async (page: Page, nickname: string) => {
  await page.getByLabel('Nickname', { exact: true }).fill(nickname)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
}
const waitForRound = (page: Page) => page.waitForFunction(() => window.game?.scene.isActive('arena'))

test('a nickname is asked once and belongs to one player', async ({ page, browser }) => {
  // Several players, each loads the game anew.
  test.slow()
  const nickname = randomNickname()
  await openNicknameWindow(page)
  await enterNickname(page, '<b>')
  await expect(page.getByRole('alert').filter({ hasText: '2 to 16 characters' })).toBeVisible()
  await expect(page.getByLabel('Nickname', { exact: true })).toHaveValue('<b>')
  const started = page.waitForResponse(response => response.url().endsWith('/start_round'))
  await enterNickname(page, nickname)
  await waitForRound(page)
  expect((await started).status()).toBe(200)

  await page.goto('/en/')
  await expect(page.getByText(`You play as ${nickname}`)).toBeVisible()
  await page.getByRole('button', { name: 'Apply' }).click()
  await waitForRound(page)

  const context = await browser.newContext()
  const stranger = await context.newPage()
  await openNicknameWindow(stranger)
  await enterNickname(stranger, nickname.toUpperCase())
  await expect(stranger.getByText('This nickname is taken')).toBeVisible()
  await context.close()
})

test('without a connection the game is played without a nickname', async ({ page }) => {
  await page.route(`${DATABASE}/**`, route => route.abort())
  await openNicknameWindow(page)
  await enterNickname(page, randomNickname())
  await page.getByRole('button', { name: 'Play without it' }).click()
  await waitForRound(page)
  await page.evaluate(() => window.autoplay(1))
  await expect(page.getByRole('button', { name: 'Apply again' })).toBeVisible()
  await expect(page.getByText('Place this week')).toBeHidden()
})

test('a round left with the page is sent at once', async ({ page }) => {
  await openNicknameWindow(page)
  const started = page.waitForResponse(response => response.url().endsWith('/start_round'))
  await enterNickname(page, randomNickname())
  await started
  await page.waitForFunction(() => (window.game.scene.getScene('arena') as Arena).elapsedSeconds > 3.5)
  const left = page.waitForResponse(response => response.url().endsWith('/finish_round') && response.request().method() === 'POST')
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  expect((await left).status()).toBe(200)
  const { result, events } = (await left).request().postDataJSON() as { result: Record<string, unknown>, events: unknown[] }
  expect(result).toMatchObject({ outcome: 'left', winner: null, pauses: 0, level: 1 })
  expect(events.length).toBeGreaterThan(2)
})

test('the end of a round shows the places, bots have nicknames of other players', async ({ page }) => {
  await page.route(`${DATABASE}/rest/v1/rpc/finish_round`, route => route.fulfill({ json: [{ ranking: 'offers', place: 3 }, { ranking: 'share', place: 12 }] }))
  await page.route(`${DATABASE}/rest/v1/rpc/get_bot_nicknames`, route => route.fulfill({ json: ['Anna', 'Boris', 'Clara', 'David'] }))
  const nicknamesLoaded = page.waitForResponse(response => response.url().endsWith('/get_bot_nicknames'))
  await openNicknameWindow(page)
  await nicknamesLoaded
  const started = page.waitForResponse(response => response.url().endsWith('/start_round'))
  await enterNickname(page, randomNickname())
  await started
  const seenNames = await page.evaluate(() => {
    window.game.loop.sleep()
    const arena = window.game.scene.getScene('arena') as Arena
    let clock = performance.now() + 1e6
    arena.player.untouchableUntil = Infinity
    arena.levels.gainExperience = () => {}
    const botNames = new Set<string>()
    for (let i = 0; i < 60 * 20; i++) {
      window.game.headlessStep(clock += 1000 / 60, 1000 / 60)
      for (const bot of arena.bots.list.filter(({ isBurnt }) => !isBurnt)) {
        botNames.add(bot.name)
        // The next one comes instead, so the whole queue of nicknames passes by.
        arena.shots.burnOut(bot, arena.hr)
      }
    }
    arena.elapsedSeconds = 89.9
    for (let i = 0; i < 12; i++) window.game.headlessStep(clock += 1000 / 60, 1000 / 60)
    return [...botNames]
  })
  expect(seenNames).toEqual(expect.arrayContaining(['Anna', 'Boris', 'Clara', 'David', expect.stringMatching(/^Applicant #/)]))
  const scores = page.getByRole('dialog').getByRole('definition')
  await expect(scores.filter({ hasText: 'Place this week' })).toHaveText(['Place this week: 12', 'Place this week: 3'])
})

test('the leaderboard shows one list at a time, two periods and marks the player', async ({ page }) => {
  const leaders = (period: string) => [
    { place: 1, nickname: period === 'week' ? 'Anna' : 'Boris', score: 41.5, is_you: false },
    { place: 73, nickname: 'Me', score: 2, is_you: true },
  ]
  await page.route(`${DATABASE}/rest/v1/rpc/get_leaderboard`, route => route.fulfill({ json: leaders(route.request().postDataJSON().period) }))
  await page.goto('/en/')
  await waitForMenu(page)
  await page.getByRole('link', { name: 'Leaderboard' }).click()
  await expect(page.getByRole('region', { name: 'Wins' })).toBeVisible()
  await page.getByRole('button', { name: 'With the offer' }).click()
  const share = page.getByRole('region')
  await expect(share).toHaveCount(1)
  await expect(share.getByRole('listitem')).toHaveText(['1Anna41.5%', '73Me (you)2.0%'])
  await page.getByRole('button', { name: 'All time' }).click()
  await expect(share.getByRole('listitem').first()).toHaveText('1Boris41.5%')
  await page.setViewportSize({ width: 390, height: 800 })
  await expect(share.getByText('41.5%')).toBeInViewport({ ratio: 1 })
  await page.getByRole('link', { name: 'Русский' }).click()
  // The other language draws the pictures of the game anew, and the page waits for them.
  await expect(page).toHaveURL(/\/ru\/leaderboard\/$/, { timeout: 20_000 })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Лидерборд')
})

test('the game is loaded once for the menu, the leaderboard and a round', async ({ page }) => {
  await playWithoutDatabase(page)
  await page.goto('/en/')
  await waitForMenu(page)
  await page.waitForFunction(() => window.game.scene.isActive('menu-background'))
  await page.evaluate(() => {
    document.querySelector('canvas')!.dataset.first = 'yes'
  })
  await page.getByRole('link', { name: 'Leaderboard' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leaderboard')
  await page.getByRole('link', { name: 'Menu', exact: true }).click()
  await page.getByRole('button', { name: 'Apply' }).click()
  await waitForRound(page)
  await expect(page.getByRole('main')).toBeHidden()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Apply' })).toBeVisible()
  await page.waitForFunction(() => window.game.scene.isActive('menu-background') && !window.game.scene.isActive('arena'))
  await expect(page.locator('canvas[data-first]')).toHaveCount(1)
})

test('the menu shows the controls and closes them', async ({ page }) => {
  await playWithoutDatabase(page)
  await page.goto('/en/')
  await page.getByRole('button', { name: 'Controls' }).click()
  const controls = page.getByRole('dialog', { name: 'Controls' })
  await expect(controls.getByText('fly at the closest rival by themselves').first()).toBeVisible()
  await controls.getByRole('button', { name: 'Got it' }).click()
  await expect(controls).toBeHidden()
  await page.getByRole('button', { name: 'Controls' }).click()
  await page.keyboard.press('Escape')
  await expect(controls).toBeHidden()
})

test('the sound is switched in the menu and stays switched', async ({ page }) => {
  await playWithoutDatabase(page)
  await page.goto('/en/')
  await page.getByRole('switch', { name: 'Sound is on' }).click()
  await page.reload()
  await expect(page.getByRole('switch', { name: 'Sound is off' })).toHaveAttribute('aria-checked', 'false')
  await page.getByRole('button', { name: 'Apply' }).click()
  await waitForRound(page)
  await page.keyboard.press('m')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('switch', { name: 'Sound is on' })).toBeVisible()
})

test('the leaderboard says when there is no connection', async ({ page }) => {
  await page.route(`${DATABASE}/**`, route => route.abort())
  await page.goto('/en/leaderboard/')
  await expect(page.getByText('No connection. Reload the page')).toHaveCount(1)
})
