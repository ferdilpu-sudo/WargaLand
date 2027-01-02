import { expect, type Page } from '@playwright/test'

export async function checkListingPreview(page: Page) {
  const preview = page.locator('#auto-listing')
  await expect(preview).toContainText('Total 20 menit nyata')
  await expect(preview).not.toContainText(/Laba|Rugi|impas|Estimasi bahan/)
  const unit = page.locator('#auto-unit')
  const confirm = preview.locator('[data-key=makeAndList]')
  await unit.fill('1.5')
  await expect(confirm).toBeDisabled()
  await unit.fill('7510')
  await expect(confirm).toBeEnabled()
  await expect(preview).toContainText('masuk Rp14.268 (biaya Rp752)')
  await unit.fill('8000')
  await expect(preview).toContainText('masuk Rp15.200')
}

export async function checkChain(page: Page) {
  const water = page.locator('#watering')
  await water.locator('input[type=checkbox]').first().check()
  await water.locator('select').selectOption('list')
  const save = water.locator('[data-key=scheduleWater]')
  await expect(water.locator('#chain-summary')).toContainText('Petak 1 → Olah → Titip jual · 20 menit nyata')
  await water.locator('#chain-unit').fill('0')
  await expect(save).toBeDisabled()
  await water.locator('#chain-unit').fill('7510')
  await expect(water.locator('#chain-price')).toContainText('masuk Rp14.268 (biaya Rp752)')
  await save.click()
  await expect(page.locator('#agenda-tools')).toContainText('Tugas tersisa · 3')
  await expect(page.locator('main')).toContainText('Titip 2 bungkus × Rp7.510')
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.locator('nav [data-key=agenda]').click()
  await expect(page.locator('#agenda-tools')).toContainText('Tugas tersisa · 3')
}
