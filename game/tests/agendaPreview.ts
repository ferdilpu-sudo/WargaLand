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
