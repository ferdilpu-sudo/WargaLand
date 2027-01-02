import { expect, type Page } from '@playwright/test'

export async function checkMargins(page: Page) {
  await page.locator('#margins summary').click()
  const totals = page.locator('#margin-totals')
  await expect(totals).toContainText('Laba Rp1.725 sebelum tenaga')
  await expect(totals).toContainText('Penjualan Rp7.500 − biaya Rp375')
  await expect(totals).toContainText('Masuk Rp7.125 − bahan Rp5.400')
  await expect(page.locator('#margins li')).toContainText('Laba Rp1.725')
  await expect(page.locator('#margins li')).toContainText('bahan Rp5.400')
}
