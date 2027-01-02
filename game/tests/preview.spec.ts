import { test, expect } from '@playwright/test'

test('yard comparison follows rotation, selection, undo and reload', async ({ page }) => {
  await page.route('**/yards', (r) =>
    r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }),
  )
  await page.goto('/yards')
  await page.locator('[data-key=claim]').click()
  const front = page.getByRole('button', { name: 'Dekat jalan' })
  const back = page.getByRole('button', { name: 'Agak mundur' })
  await expect(front).toHaveAccessibleDescription('Depan 2 m Belakang 9 m')
  await expect(back).toHaveAccessibleDescription('Depan 9 m Belakang 2 m')
  await page.locator('[data-key=rotate]').click()
  await expect(back).toHaveAccessibleDescription('Depan 10 m Belakang 2 m')
  await back.click()
  await expect(back).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('main')).toContainText('Halaman depan 10 m')
  await front.click()
  await expect(page.locator('main')).toContainText('Halaman depan 2 m')
  await page.locator('[data-key=undo]').click()
  await expect(back).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(back).toHaveAttribute('aria-pressed', 'true')
})
