import { devices, expect, type Page } from '@playwright/test'
import { test } from './silent.ts'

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
    expect((await page.goto(`/${lang}/`))?.status()).toBe(200)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    expect((await page.locator('meta[name=description]').getAttribute('content'))!.length).toBeGreaterThan(100)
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

test('an unknown address answers 404', async ({ request }) => {
  expect((await request.get('/fr/')).status()).toBe(404)
})

test('a phone gets a refusal and does not load the game', async ({ browser }) => {
  const context = await browser.newContext({ ...devices['Pixel 7'], locale: 'ru-RU' }), page = await context.newPage()
  await page.goto('/ru/')
  await expect(page.getByText('Ваш отклик отклонён')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
  await expect(page.locator('canvas')).toHaveCount(0)
  await context.close()
})
