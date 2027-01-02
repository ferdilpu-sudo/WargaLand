import { test, expect } from '@playwright/test'
test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
test('offline earnings survive reload and the receipt leaves stock and cash unchanged', async ({ page }) => {
  const url = 'http://127.0.0.1:8794/report-test'
  await page.route(url, (r) => r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }))
  await page.goto(url)
  await page.waitForSelector('canvas[data-avatar=ready]')
  for (const key of ['claim', 'skip', 'spawn', 'take', 'four', 'store', 'kebun']) {
    if (key === 'kebun') await page.locator('[data-goal=kebun]').tap()
    await page
      .locator('[data-key=' + key + ']')
      .last()
      .tap()
    await expect(page.locator('body')).not.toHaveClass(/busy/)
  }
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.locator('nav [data-key=agenda]').tap()
  const report = page.locator('.business')
  await expect(report).toContainText('4 singkong · Rp16.000')
  await expect(report).toContainText('Tas 0 · Peti 2')
  const save = () => page.evaluate(() => localStorage.getItem('WargaLand.Pulang.offline.1'))
  const before = await save()
  expect(before).toBeTruthy()
  await expect(report).not.toContainText(/Laba|Rugi|modal/i)
  await expect(report.locator('input')).toHaveCount(0)
  await expect(page.locator('#cash')).toHaveText('Rp16.000')
  expect(await save()).toBe(before)
})
