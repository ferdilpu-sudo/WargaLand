import { expect, type Page } from '@playwright/test'

export async function checkMargins(page: Page) {
  await expect(page.locator('#last-sale')).toContainText('masuk Rp7.125')
  await expect(page.locator('#last-sale')).not.toContainText(/Laba|Rugi|bahan/)
  await page.locator('.profit summary').click()
  await expect(page.locator('.profit')).toContainText('Laba Rp1.725')
  await page.locator('#margins > summary').click()
  await expect(page.locator('#margins li')).toContainText('Masuk Rp7.125 · Biaya Rp375')
}
