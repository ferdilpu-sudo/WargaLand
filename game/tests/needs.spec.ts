import { test, expect, type Page } from '@playwright/test'

const click = async (page: Page, key: string) => {
  await page.locator(`main [data-key=${key}]`).last().click()
  await expect(page.locator('body')).not.toHaveClass(/busy/)
}
for (const size of ['normal', 'largest'])
  test('recover from every low condition without money, text ' + size, async ({ page }, info) => {
    await page.setViewportSize(size === 'largest' ? { width: 320, height: 568 } : { width: 360, height: 640 })
    await page.addInitScript((size) => {
      const key = 'WargaLand.Pulang.offline.1'
      if (size === 'largest') document.addEventListener('DOMContentLoaded', () => (document.documentElement.dataset.text = size))
      if (localStorage.getItem(key)) return
      const save = { avatar: 'female', version: 9, plot: 3, stage: 'home', ridge: 0, paint: 0, spawn: true }
      const plan = { x: 4, z: 5, turn: 0, door: 2, frame: 0 }
      const items = { bag: 0, chest: 0, feast: 0, balance: 0, goal: 'kebun' }
      const needs = { fed: 10, energy: 10, clean: 10, mood: 10, at: Math.floor(Date.now() / 1000) }
      localStorage.setItem(key, JSON.stringify({ ...save, ...items, plan, needs }))
    }, size)
    await page.route('**/needs', (r) =>
      r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }),
    )
    await page.goto('/needs')
    await page.waitForSelector('canvas[data-avatar=ready]')
    await expect(page.locator('main [data-key=needs]')).toHaveText('Kondisi · lapar, lelah, kotor, jenuh')
    await click(page, 'needs')
    await expect(page.locator('main')).toContainText('Kerja fisik 15% lebih lama')
    const overflow = await page.evaluate(() =>
      [document.querySelector('main')!, ...document.querySelectorAll('main button')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.outerHTML.slice(0, 80)),
    )
    expect(overflow).toEqual([])
    await page.screenshot({ path: info.outputPath('needs.png') })
    await click(page, 'rest')
    const wake = page.locator('main [data-key=wake]')
    await expect(wake).toBeDisabled()
    await expect(wake).toHaveText(/Beristirahat · \d+ detik/)
    await page.reload()
    await page.waitForSelector('canvas[data-avatar=ready]')
    await click(page, 'needs')
    await expect(wake).toHaveText('Bangun segar · Energi +50')
    await click(page, 'wake')
    await expect(page.locator('#need-energy')).toHaveAttribute('value', '60')
    for (const meter of ['fed', 'clean', 'mood']) await click(page, 'aid-' + meter)
    await click(page, 'wash')
    await expect(page.locator('#need-clean')).toHaveAttribute('value', '100')
    await expect(page.locator('main [data-key=cook]')).toBeDisabled()
    await click(page, 'house')
    await expect(page.locator('main [data-key=needs]')).toHaveText(/Kondisi · (baik|lapar)/)
  })
