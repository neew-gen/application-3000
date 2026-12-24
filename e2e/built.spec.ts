import { devices, expect } from '@playwright/test'
import { test } from './silent.ts'

test('the built game starts and runs without errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto('/')
  await expect(page).toHaveTitle(/Отклик №\s3000/)
  await page.getByRole('button', { name: 'Откликнуться' }).click()
  await expect(page.locator('#start')).toBeHidden()
  await page.keyboard.down('d')
  await page.keyboard.press('Space')
  await page.mouse.click(700, 300)
  await page.keyboard.press('q')
  await page.waitForTimeout(3000)
  await page.keyboard.up('d')
  expect(errors).toEqual([])
  expect(await page.evaluate(() => 'autoplay' in window)).toBe(false)
})

test('a phone gets a refusal', async ({ browser }) => {
  const context = await browser.newContext(devices['Pixel 7']), page = await context.newPage()
  await page.goto('/')
  await expect(page.getByText('Ваш отклик отклонён')).toBeVisible()
  await expect(page.locator('#start')).toBeHidden()
  await context.close()
})
