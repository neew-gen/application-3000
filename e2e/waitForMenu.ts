import { expect, type Page } from '@playwright/test'

/** The game draws its pictures first: a second alone, several seconds next to other browsers. */
export const waitForMenu = (page: Page) => expect(page.getByRole('button', { name: 'Apply' })).toBeEnabled({ timeout: 20_000 })
