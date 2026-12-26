import { devices, expect, test, type Page } from '@playwright/test'
import { playWithoutDatabase } from './withoutDatabase.ts'

const collectErrors = (page: Page) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  return errors
}

const SIDES = [
  { lang: 'ru', title: /Отклик №\s3000/, start: 'Откликнуться', other: 'English', pause: 'Пауза' },
  { lang: 'en', title: 'Application No. 3000', start: 'Apply', other: 'Русский', pause: 'Pause' },
]

for (const { lang, title, start, pause } of SIDES) {
  test(`the built game starts and runs without errors: ${lang}`, async ({ page }) => {
    const errors = collectErrors(page)
    await playWithoutDatabase(page)
    await page.goto(`/${lang}/`)
    await expect(page).toHaveTitle(title)
    await page.getByRole('button', { name: start }).click()
    await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
    await page.keyboard.down('d')
    await page.keyboard.press('Space')
    await page.mouse.click(700, 300)
    await page.keyboard.press('q')
    await page.waitForTimeout(3000)
    await page.keyboard.up('d')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: pause })).toBeVisible()
    expect(errors).toEqual([])
    expect(await page.evaluate(() => 'autoplay' in window)).toBe(false)
  })
}

for (const { lang, title } of SIDES) {
  test(`the page is readable without JavaScript: ${lang}`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false }), page = await context.newPage()
    const response = await page.goto(`/${lang}/`)
    expect(response!.status()).toBe(200)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    const description = await page.locator('meta[name=description]').getAttribute('content')
    expect(description!.length).toBeGreaterThan(100)
    await expect(page.locator('link[rel=alternate][hreflang]')).toHaveCount(3)
    await context.close()
  })
}

for (const { lang, board } of [{ lang: 'ru', board: 'Список лучших' }, { lang: 'en', board: 'Leaderboard' }]) {
  test(`the leaderboard has its own readable address: ${lang}`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false }), page = await context.newPage()
    const response = await page.goto(`/${lang}/leaderboard/`)
    expect(response!.status()).toBe(200)
    await expect(page).toHaveTitle(new RegExp(`^${board}`))
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(board)
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', new RegExp(`/${lang}/leaderboard/$`))
    await expect(page.locator('link[rel=alternate][hreflang]')).toHaveCount(3)
    await context.close()
  })
}

test('the root page offers the languages without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false }), page = await context.newPage()
  await page.goto('/')
  await expect(page.getByRole('link')).toHaveText(['Русский', 'English'])
  await expect(page.locator('link[rel=alternate][hreflang]')).toHaveCount(3)
  await context.close()
})

test('the language is switched by hand and the choice is remembered', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'ru-RU' }), page = await context.newPage(), errors = collectErrors(page)
  await playWithoutDatabase(page)
  await page.goto('/')
  await expect(page).toHaveURL(/\/ru\/$/)
  await page.getByRole('link', { name: 'English' }).click()
  await expect(page).toHaveURL(/\/en\/$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Apply' })).toBeEnabled()
  await expect(page.locator('canvas')).toHaveCount(1)
  await page.goto('/')
  await expect(page).toHaveURL(/\/en\/$/)
  expect(errors).toEqual([])
  await context.close()
})

for (const [locale, lang] of [['ru-RU', 'ru'], ['de-DE', 'en']]) {
  test(`a browser in ${locale} gets the page in ${lang}`, async ({ browser }) => {
    const context = await browser.newContext({ locale }), page = await context.newPage()
    await page.goto('/')
    await expect(page).toHaveURL(new RegExp(`/${lang}/$`))
    await context.close()
  })
}

for (const lang of ['ru', 'en']) {
  test(`the game on the home screen keeps every language inside: ${lang}`, async ({ page, request }) => {
    await page.goto(`/${lang}/`)
    const address = await page.locator('link[rel=manifest]').getAttribute('href')
    const response = await request.get(address!)
    const manifest = await response.json()
    expect(manifest).toMatchObject({ lang, scope: '/', start_url: '/', display: 'standalone' })
  })

  test(`every picture named in the page exists: ${lang}`, async ({ page, request }) => {
    await page.goto(`/${lang}/`)
    const manifestResponse = await request.get(`/${lang}.webmanifest`)
    const manifest = await manifestResponse.json() as { icons: { src: string }[] }
    const named = await page.locator('link[rel=icon], link[rel=apple-touch-icon], meta[property="og:image"], meta[name="twitter:image"]')
      .evaluateAll(tags => tags.map(tag => tag.getAttribute('href') ?? tag.getAttribute('content')!))
    expect(named).toHaveLength(4)
    for (const address of [...named, ...manifest.icons.map(({ src }) => src)]) {
      const response = await request.get(new URL(address, page.url()).pathname)
      expect(response.headers()['content-type'], address).toBe('image/png')
    }
  })
}

test('search engines get the map of the site', async ({ request }) => {
  const robotsResponse = await request.get('/robots.txt')
  const robots = await robotsResponse.text()
  expect(robots).toMatch(/Sitemap: https:.*\/sitemap\.xml/)
  const mapResponse = await request.get('/sitemap.xml')
  const map = await mapResponse.text()
  for (const address of ['/ru/', '/en/', '/ru/leaderboard/', '/en/leaderboard/']) expect(map).toContain(`${address}</loc>`)
})

test('an unknown address answers 404', async ({ request }) => {
  const response = await request.get('/fr/')
  expect(response.status()).toBe(404)
})

test('a phone held upright asks to be turned, on its side it plays', async ({ browser }) => {
  const context = await browser.newContext({ ...devices['Pixel 7'], locale: 'ru-RU' }), page = await context.newPage(), errors = collectErrors(page)
  await playWithoutDatabase(page)
  await page.goto('/ru/')
  await expect(page.getByRole('dialog', { name: 'Поверните телефон' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Откликнуться' })).toBeHidden()
  await page.getByRole('link', { name: 'Список лучших' }).tap()
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Список лучших')
  await page.goto('/ru/')
  await page.setViewportSize({ width: 863, height: 360 })
  await page.getByRole('button', { name: 'Откликнуться' }).tap()
  await expect(page.getByTestId('joystick')).toBeVisible()
  await page.waitForTimeout(2000)
  expect(errors).toEqual([])
  await context.close()
})
