import { expect, type Page } from '@playwright/test'

// Press a button in the panel. Places are kept in a folded list on the home screen.
export async function click(page: Page, key: string) {
  const button = page.locator(`main [data-key=${key}]`).last()
  await button.waitFor({ state: 'attached' })
  if (await page.locator(`main .places:not([open]) [data-key=${key}]`).count())
    await page.locator('main .places summary').click()
  await button.click()
  await expect(page.locator('body')).not.toHaveClass(/busy/)
}
