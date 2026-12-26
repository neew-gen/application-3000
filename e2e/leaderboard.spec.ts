import { expect, test, type Page } from '@playwright/test'
import type { Arena } from '../src/app/[lang]/(game)/engine/Arena.ts'
import { playWithoutDatabase } from './withoutDatabase.ts'
import { waitForMenu } from './waitForMenu.ts'

const DATABASE = 'http://127.0.0.1:54321'
const randomNickname = () => `t${Math.random().toString(36).slice(2, 12)}`

const openNicknameWindow = async (page: Page) => {
  await page.goto('/en/')
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page.getByRole('dialog', { name: 'How may we address you?' })).toBeVisible()
}
const enterNickname = async (page: Page, nickname: string) => {
  const own = page.getByRole('button', { name: 'My own' })
  if (await own.isVisible()) await own.click()
  await page.getByRole('textbox', { name: 'Nickname' }).fill(nickname)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
}
const choose = async (page: Page, label: string, title: string) => {
  await page.getByRole('combobox', { name: label }).click()
  await page.getByRole('option', { name: title }).click()
}
const waitForRound = (page: Page) => page.waitForFunction(() => window.game?.scene.isActive('arena'))

test('a nickname is asked once and belongs to one player', async ({ page, browser }) => {
  // Several players, each loads the game anew.
  test.slow()
  const nickname = randomNickname()
  await openNicknameWindow(page)
  await enterNickname(page, '<b>')
  await expect(page.getByRole('alert').filter({ hasText: '2 to 16 characters' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Nickname' })).toHaveValue('<b>')
  const started = page.waitForResponse(response => response.url().endsWith('/start_round'))
  await enterNickname(page, nickname)
  await waitForRound(page)
  const startResponse = await started
  expect(startResponse.status()).toBe(200)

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

test('a ready nickname is chosen from the list, at random or as it is offered', async ({ page }) => {
  await openNicknameWindow(page)
  const list = page.getByRole('combobox', { name: 'Nickname' })
  await expect(list).toHaveText('Salary range please')
  await page.getByRole('button', { name: 'Random' }).click()
  await expect(list).not.toHaveText('Salary range please')
  await list.click()
  await page.getByRole('option', { name: 'Any updates' }).click()
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(list).toHaveText('Any updates')
  const asked = page.waitForRequest(request => request.url().endsWith('/take_nickname') && request.method() === 'POST')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  const request = await asked
  expect(request.postDataJSON()).toEqual({ wanted: 'Any updates', numbered: true })
  await waitForRound(page)
  expect(await page.evaluate(() => localStorage.getItem('nickname'))).toMatch(/^Any updates( \d+)?$/)
})

test('the nickname is changed from the menu', async ({ page }) => {
  await openNicknameWindow(page)
  await enterNickname(page, randomNickname())
  await waitForRound(page)
  await page.goto('/en/')
  const chosen = randomNickname()
  await page.getByRole('button', { name: /^You play as/ }).click()
  await page.getByRole('button', { name: 'My own' }).click()
  await page.getByRole('textbox', { name: 'Nickname' }).fill(chosen)
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.getByRole('button', { name: `You play as ${chosen}` }).click()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('once a minute')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: `You play as ${chosen}` })).toBeVisible()
})

test('without a connection the game is played without a nickname', async ({ page }) => {
  await page.route(`${DATABASE}/**`, route => route.abort())
  await openNicknameWindow(page)
  await enterNickname(page, randomNickname())
  await page.getByRole('button', { name: 'Play without it' }).click()
  await waitForRound(page)
  await page.evaluate(() => window.autoplay(1))
  await expect(page.getByRole('button', { name: 'Apply again' })).toBeVisible()
  await expect(page.getByText('Place: ').filter({ visible: true })).toHaveCount(0)
})

test('a round left with the page is sent at once', async ({ page }) => {
  await openNicknameWindow(page)
  const started = page.waitForResponse(response => response.url().endsWith('/start_round'))
  await enterNickname(page, randomNickname())
  await started
  await page.waitForFunction(() => (window.game.scene.getScene('arena') as Arena).elapsedSeconds > 3.5)
  const left = page.waitForResponse(response => response.url().endsWith('/finish_round') && response.request().method() === 'POST')
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  const finishResponse = await left
  expect(finishResponse.status()).toBe(200)
  const { result, events } = finishResponse.request().postDataJSON() as { result: Record<string, unknown>, events: unknown[] }
  expect(result).toMatchObject({ outcome: 'left', winner: null, pauses: 0, level: 1 })
  expect(events.length).toBeGreaterThan(2)
})

test('the end of a round shows the places, bots have nicknames of other players', async ({ page }) => {
  let answer = () => {}
  const isAnswered = new Promise<void>(resolve => { answer = resolve })
  await page.route(`${DATABASE}/rest/v1/rpc/finish_round`, async route => {
    await isAnswered
    await route.fulfill({ json: [{ ranking: 'offers', place: 3 }, { ranking: 'seconds', place: 12 }] })
  })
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
  await expect(page.getByText('Saving the result…')).toBeVisible()
  const heightOfWindow = () => page.getByRole('dialog').evaluate(element => (element as HTMLElement).offsetHeight)
  const heightBefore = await heightOfWindow()
  answer()
  await expect(scores.filter({ hasText: 'Place: ', visible: true })).toHaveText(['Place: 12', 'Place: 3'])
  await expect(page.getByRole('status')).toHaveText('These are your places among all players in the last 7 days.')
  expect(await heightOfWindow()).toBe(heightBefore)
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
  await choose(page, 'KPI', 'Offer time in one game')
  const list = page.getByRole('region')
  await expect(list).toHaveCount(1)
  await expect(list.getByRole('listitem')).toHaveText(['1Anna41.5 s (46%)', '73Me (you)2.0 s (2%)'])
  await choose(page, 'Reporting period', 'All time')
  await expect(list.getByRole('listitem').first()).toHaveText('1Boris41.5 s (46%)')
  await page.setViewportSize({ width: 390, height: 800 })
  await expect(list.getByText('41.5 s (46%)')).toBeInViewport({ ratio: 1 })
  await page.getByRole('link', { name: 'Русский' }).click()
  // The other language draws the pictures of the game anew, and the page waits for them.
  await expect(page).toHaveURL(/\/ru\/leaderboard\/$/, { timeout: 20_000 })
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Список лучших')
})

test('time and burnt out are compared by one game or by all games together', async ({ page }) => {
  const scores: Record<string, number> = { seconds: 41.5, seconds_total: 725.4, burnt: 20, burnt_total: 340 }
  await page.route(`${DATABASE}/rest/v1/rpc/get_leaderboard`, route => {
    const { ranking } = route.request().postDataJSON() as { ranking: string }
    return route.fulfill({ json: [{ place: 1, nickname: ranking, score: scores[ranking] ?? 1, is_you: false }] })
  })
  await page.goto('/en/leaderboard/')
  const row = page.getByRole('region').getByRole('listitem')
  await expect(row).toHaveText('1offers1')
  for (const [title, text] of [
    ['Offer time in one game', '1seconds41.5 s (46%)'],
    ['Total offer time', '1seconds_total12 min 5 s'],
    ['Burnt out in one game', '1burnt20'],
    ['Total burnt out', '1burnt_total340'],
    ['Level in one game', '1level1'],
  ]) {
    await choose(page, 'KPI', title)
    await expect(row).toHaveText(text)
    await expect(page.getByRole('region', { name: title })).toBeVisible()
  }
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
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Leaderboard')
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
  await expect(controls.getByText('fly by themselves at whoever is closer').first()).toBeVisible()
  await expect(controls.getByRole('button', { name: 'Got it' })).toBeInViewport({ ratio: 1 })
  await controls.getByRole('button', { name: 'Got it' }).click()
  await expect(controls).toBeHidden()
  await page.getByRole('button', { name: 'Controls' }).click()
  await page.keyboard.press('Escape')
  await expect(controls).toBeHidden()
})

test('the sound is switched in the menu and stays switched', async ({ page }) => {
  await playWithoutDatabase(page)
  await page.goto('/en/')
  await page.getByRole('button', { name: 'Sound is on' }).click()
  await page.getByRole('checkbox', { name: 'Sound' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Sound is off' })).toBeVisible()
  await page.getByRole('button', { name: 'Apply' }).click()
  await waitForRound(page)
  await page.keyboard.press('m')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Sound is on' })).toBeVisible()
})

test('the voices are off until the player wants them, and every round tells about it', async ({ page }) => {
  await openNicknameWindow(page)
  const started = page.waitForResponse(response => response.url().endsWith('/start_round'))
  await enterNickname(page, randomNickname())
  await started
  // A round of the first three seconds is not saved.
  await page.waitForFunction(() => (window.game.scene.getScene('arena') as Arena).elapsedSeconds > 3.5)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Sound is on' }).click()
  await page.getByRole('checkbox', { name: 'yell at me', checked: true }).click()
  await expect(page.getByRole('checkbox', { name: 'yell at me', checked: false })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sound is on' })).toBeVisible()
  await page.keyboard.press('Escape')
  const left = page.waitForResponse(response => response.url().endsWith('/finish_round') && response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  const finishResponse = await left
  expect(finishResponse.status()).toBe(200)
  expect(finishResponse.request().postDataJSON()).toMatchObject({ result: { sound: 'all' } })
  await waitForMenu(page)
  await page.reload()
  await page.getByRole('button', { name: 'Sound is on' }).click()
  await expect(page.getByRole('checkbox', { name: 'yell at me', checked: false })).toBeVisible()
})

test('an easy win makes the next round a little harder', async ({ page }) => {
  await playWithoutDatabase(page)
  await page.addInitScript(() => localStorage.setItem('difficulty', '0.5'))
  await page.goto('/en/')
  await page.getByRole('button', { name: 'Apply' }).click()
  await waitForRound(page)
  const difficulty = await page.evaluate(() => {
    const arena = window.game.scene.getScene('arena') as Arena
    arena.offer.secondsHeld.set(arena.player.name, 80)
    arena.elapsedSeconds = 89.9
    return arena.difficulty
  })
  expect(difficulty).toBe(0.5)
  await page.getByRole('button', { name: 'Apply again' }).click()
  const nextDifficulty = await page.evaluate(() => (window.game.scene.getScene('arena') as Arena).difficulty)
  expect(nextDifficulty).toBeGreaterThan(0.5)
  expect(nextDifficulty).toBeLessThan(0.6)
})

test('the chosen length of a round is remembered, played, sent and shown in its own list', async ({ page }) => {
  await playWithoutDatabase(page)
  await page.goto('/en/')
  const lengths = page.getByRole('group', { name: 'How long a game lasts' })
  await expect(lengths.getByRole('button', { pressed: true })).toContainText('Screening 1:30')
  await lengths.getByRole('button', { name: 'Nine circles' }).click()
  await page.reload()
  await expect(lengths.getByRole('button', { pressed: true })).toContainText('Nine circles 3:00')

  const started = page.waitForRequest(request => request.url().endsWith('/start_round') && request.method() === 'POST')
  await page.getByRole('button', { name: 'Apply' }).click()
  await waitForRound(page)
  const startRequest = await started
  expect(startRequest.postDataJSON()).toMatchObject({ round_seconds: 180 })
  const isOverAt = (second: number) => page.evaluate(elapsedSeconds => {
    const arena = window.game.scene.getScene('arena') as Arena
    window.game.loop.sleep()
    arena.player.untouchableUntil = Infinity
    arena.elapsedSeconds = elapsedSeconds
    let clock = performance.now() + 1e6 + elapsedSeconds * 1000
    for (let i = 0; i < 12; i++) window.game.headlessStep(clock += 1000 / 60, 1000 / 60)
    return arena.isOver
  }, second)
  expect(await isOverAt(89.9)).toBe(false)
  expect(await isOverAt(179.9)).toBe(true)
  await expect(page.getByRole('button', { name: 'Apply again' })).toBeVisible()

  const asked = page.waitForRequest(request => request.url().endsWith('/get_leaderboard') && request.postDataJSON()?.round_seconds === 180)
  await page.goto('/en/leaderboard/')
  await asked
  await expect(page.getByRole('combobox', { name: 'Hiring stage' })).toContainText('Nine circles 3:00')
  const askedAgain = page.waitForRequest(request => request.url().endsWith('/get_leaderboard') && request.postDataJSON()?.round_seconds === 120)
  await choose(page, 'Hiring stage', 'Interview 2:00')
  await askedAgain
})

test('the leaderboard says when there is no connection', async ({ page }) => {
  await page.route(`${DATABASE}/**`, route => route.abort())
  await page.goto('/en/leaderboard/')
  await expect(page.getByText('No connection. Reload the page')).toHaveCount(1)
})

test('the yellow side of the menu stands still when the player comes back from the leaderboard', async ({ page }) => {
  await playWithoutDatabase(page)
  await page.goto('/en/leaderboard/')
  await page.waitForFunction(() => window.game?.scene.isActive('menu-background'), null, { timeout: 20_000 })
  const sizes = await page.evaluate(async () => {
    const seen = new Set<string>()
    document.querySelector<HTMLElement>('main a[data-hotkey=Escape]')!.click()
    let framesLeft = 40
    while (framesLeft > 0) {
      await new Promise(requestAnimationFrame)
      const side = document.querySelector('main div.bg-menu[aria-hidden]')
      if (!side) continue
      const { x, y, width, height } = side.getBoundingClientRect()
      seen.add([x, y, width, height].map(Math.round).join())
      framesLeft--
    }
    return [...seen]
  })
  const { width, height } = page.viewportSize()!
  expect(sizes).toEqual([`0,0,${width},${height}`])
})
