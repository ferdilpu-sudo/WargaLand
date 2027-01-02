import { test, expect, type Page } from '@playwright/test'

async function open(page: Page) {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/')
  await page.waitForSelector('canvas[data-avatar=ready]')
}
const click = (page: Page, key: string) => page.locator('[data-key=' + key + ']').last().click()

test('continue the same home on a second device, then remove the first', async ({ page, browser }, info) => {
  await open(page)
  await page.locator('[data-select=plot]').selectOption('10')
  for (const key of ['claim', 'skip', 'spawn', 'take', 'four']) await click(page, key)
  await expect(page.locator('#cash')).toHaveText('Rp16.000')
  await page.locator('nav [data-key=bag]').click()
  await page.getByRole('button', { name: 'Buat kode' }).click()
  await expect(page.locator('#pair-code')).toHaveText(/^\w{5}-\w{5}$/)
  await page.locator('#pair-code').scrollIntoViewIfNeeded()
  await page.screenshot({ path: info.outputPath('code.png') })
  const code = await page.locator('#pair-code').innerText()

  const context = await browser.newContext({ baseURL: info.project.use.baseURL })
  const other = await context.newPage()
  await open(other)
  await other.getByText('Sudah punya rumah di perangkat lain?').click()
  const input = other.getByLabel('Kode dari Tas')
  await input.fill('AAAAA-AAAAA')
  await input.press('Enter')
  await expect(other.locator('#device-status')).toContainText('Kode salah')
  await input.fill(code.toLowerCase())
  await other.screenshot({ path: info.outputPath('link.png') })
  await other.getByRole('button', { name: 'Lanjutkan rumahku' }).click()
  await expect(other.locator('main h1')).toHaveText('2 singkong di tas')
  await expect(other.locator('#cash')).toHaveText('Rp16.000')

  // One active session: the first device must take over before changing anything.
  await page.locator('nav [data-key=house]').click()
  await click(page, 'store')
  await expect(page.locator('main')).toContainText('Sesi lain aktif')

  await other.locator('nav [data-key=bag]').click()
  await other.getByRole('button', { name: 'Putuskan perangkat lain' }).click()
  await other.getByRole('button', { name: 'Ya, putuskan' }).click()
  await expect(other.locator('#device-status')).toContainText('Hanya perangkat ini')
  await page.reload()
  await expect(page.locator('main h1')).toHaveText('Pilih kavlingmu')
  await other.reload()
  await expect(other.locator('main h1')).toHaveText('2 singkong di tas')
  await context.close()
})

test('offline page has no device controls', async ({ page }) => {
  await page.route('**/solo', (r) =>
    r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }),
  )
  await page.goto('/solo')
  await page.waitForSelector('canvas[data-avatar=ready]')
  await expect(page.locator('.devices')).toHaveCount(0)
  await click(page, 'claim')
  await page.locator('nav [data-key=bag]').click()
  await expect(page.locator('.devices')).toHaveCount(0)
})
