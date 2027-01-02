import { test, expect } from '@playwright/test'

for (const mode of ['online', 'offline']) {
  test(mode + ' split preview, over-allocation and saved receipt', async ({ page }, info) => {
    await page.setViewportSize({ width: 360, height: 640 })
    if (mode === 'offline')
      await page.route('**/basket', (r) =>
        r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }),
      )
    await page.goto(mode === 'offline' ? '/basket' : '/')
    await page.waitForSelector('canvas[data-avatar=ready]')
    await page.locator('[data-select=plot]').selectOption('22')
    const click = (key: string) =>
      page
        .locator('[data-key=' + key + ']')
        .last()
        .click()
    for (const key of ['claim', 'skip', 'spawn', 'take']) await click(key)
    await page.locator('.split summary').click()
    const submit = page.getByRole('button', { name: 'Konfirmasi pembagian' })
    await page.locator('#sale-count').selectOption('5')
    await page.locator('#feast-count').selectOption('2')
    await expect(submit).toBeDisabled()
    await expect(page.locator('#cash')).toHaveText('Rp0')
    await page.locator('#sale-count').selectOption('2')
    await expect(page.locator('.split output')).toContainText('Sisa ke peti 2 · Pendapatan +Rp8.000')
    await submit.scrollIntoViewIfNeeded()
    await page.screenshot({ path: info.outputPath('split.png') })
    await submit.click()
    await expect(page.locator('main h1')).toHaveText('Rencana berikutnya')
    await expect(page.locator('#cash')).toHaveText('Rp8.000')
    await expect(page.locator('.receipt')).toContainText('Disimpan 2 · Jamuan Pak Harjo 2')
    await click('teras')
    await expect(page.locator('main h1')).toHaveText('Rumahmu siap')
    await page.reload()
    await page.waitForSelector('canvas[data-avatar=ready]')
    await click('bag')
    await expect(page.locator('.receipt')).toContainText('Panen pertama · +Rp8.000')
    await expect(page.locator('main')).toContainText('Peti 2 · Jamuan 2')
  })
}
