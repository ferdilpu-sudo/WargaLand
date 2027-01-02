import { test, expect, type Page } from '@playwright/test'
import { click } from './click.ts'

const ready = (page: Page) => page.waitForSelector('canvas[data-avatar=ready]')

test('sell at the shared stall, take an order, see it from another account', async ({
  page,
  browser,
}, info) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/')
  await ready(page)
  await page.locator('[data-select=plot]').selectOption('8')
  for (const key of ['claim', 'skip', 'spawn', 'take', 'store']) await click(page, key)
  await page.getByRole('button', { name: 'Kebun', exact: true }).click()
  await page.locator('#choose-goal').click()
  await expect(page.locator('main h1')).toHaveText('Rumahmu siap')
  await click(page, 'warung')
  await expect(page.locator('main h1')).toHaveText('Warung Bu Sari')
  await expect(page.locator('main [data-key=supply]')).toBeDisabled()
  await expect(page.locator('main')).toContainText('setelah penjualan pertamamu')
  // The chest is at home, so fetching from it is a walk back.
  await click(page, 'withdrawAll')
  await expect(page.locator('main')).toContainText('Buka peti · 0')
  await click(page, 'warung')
  await expect(page.locator('main [data-key=supply]')).toHaveText('Jual 6 · +Rp21.600')
  await click(page, 'supplyOne')
  await expect(page.locator('#cash')).toHaveText('Rp3.600')
  await click(page, 'accept')
  await expect(page.locator('#order')).toContainText('Pesananmu 5 singkong · sisa 60 menit')
  await expect(page.locator('#stall')).toContainText('dipesan 5')
  await page.waitForTimeout(400)
  await page.screenshot({ path: info.outputPath('order.png') })

  const visitor = await (await browser.newContext()).newPage()
  await visitor.goto(new URL('/', page.url()).href)
  await ready(visitor)
  await visitor.locator('[data-select=plot]').selectOption('9')
  for (const key of ['claim', 'skip', 'spawn', 'take', 'store']) await click(visitor, key)
  await visitor.getByRole('button', { name: 'Teras', exact: true }).click()
  await visitor.locator('#choose-goal').click()
  await expect(visitor.locator('main h1')).toHaveText('Rumahmu siap')
  await click(visitor, 'warung')
  await expect(visitor.locator('#stall')).toContainText('dipesan 5')
  await visitor.context().close()

  await page.reload()
  await ready(page)
  await click(page, 'warung')
  await click(page, 'deliver')
  await expect(page.locator('#cash')).toHaveText('Rp21.600')
  await expect(page.locator('main')).toContainText('Sudah 1 pesanan beres')
  await expect(page.locator('#stall')).not.toContainText('dipesan')
  await expect(page.locator('main [data-key=supply]')).toHaveText('Tas kosong')
  await click(page, 'refresh')
  await click(page, 'buy')
  await expect(page.locator('#cash')).toHaveText('Rp17.200')
  await expect(page.locator('#trade-receipt')).toContainText('Pembelian terakhir · 1 × Rp4.400')
  await page.screenshot({ path: info.outputPath('cooperative.png') })
})

for (const size of ['normal', 'largest'])
  test('offline stall fills up and keeps its stock, text ' + size, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.addInitScript((size) => {
      const key = 'WargaLand.Pulang.offline.1'
      if (localStorage.getItem(key)) return
      const save = { avatar: 'female', version: 9, plot: 3, stage: 'home', ridge: 0, paint: 0, spawn: true }
      const plan = { x: 4, z: 5, turn: 0, door: 2, frame: 0 }
      const items = { bag: 25, chest: 6, feast: 0, balance: 0, goal: 'teras', supplied: 1 }
      localStorage.setItem(key, JSON.stringify({ ...save, ...items, plan }))
      if (size === 'largest')
        document.addEventListener('DOMContentLoaded', () => (document.documentElement.dataset.text = size))
    }, size)
    await page.route('**/stall', (r) =>
      r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }),
    )
    await page.goto('/stall')
    await ready(page)
    await click(page, 'warung')
    await click(page, 'accept')
    await expect(page.locator('main [data-key=supply]')).toHaveText(/Jual 1[34] ·/)
    const overflow = await page.evaluate(() =>
      [document.querySelector('main')!, ...document.querySelectorAll('main button'), document.documentElement]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.outerHTML.slice(0, 80)),
    )
    expect(overflow).toEqual([])
    await click(page, 'supply')
    await expect(page.locator('main [data-key=supply]')).toHaveText('Warung sedang penuh')
    await page.reload()
    await ready(page)
    await click(page, 'warung')
    await expect(page.locator('#stall')).toContainText(/Stok 2[3-5] dari 30 · dipesan 5/)
    await click(page, 'deliver')
    await expect(page.locator('main')).toContainText('Sudah 1 pesanan beres')
  })
