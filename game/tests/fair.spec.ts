import { test, expect, type Page } from '@playwright/test'
import { click } from './click.ts'

async function openFestival(page: Page) {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.addInitScript(() => {
    Date.now = () => Date.parse('2027-01-02T17:59:00+08:00') + Number(localStorage.getItem('shift'))
    const key = 'WargaLand.Pulang.offline.1'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
      avatar: 'female', version: 9, plot: 3, stage: 'home', ridge: 0, paint: 0, spawn: true,
      plan: { x: 4, z: 5, turn: 0, door: 2, frame: 0 }, goal: 'kebun',
      garden: Array.from({ length: 6 }, (_, i) => i < 3 ? { planted: 1, watered: true } : null),
      bag: 1, chest: 0, feast: 0, balance: 0, chipBag: 2,
    }))
  })
  await page.route('**/fair-test', r => r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }))
  await page.goto('/fair-test')
  await page.waitForSelector('canvas[data-avatar=ready]')
}

test('festival stories, market souvenirs and hall donations persist across reloads', async ({ page }) => {
  await openFestival(page)
  const agenda = page.locator('nav [data-key=agenda]')
  await agenda.click()
  await expect(page.locator('#memories')).toHaveCount(0)
  const stories = page.locator('#stories')
  await expect(stories).toContainText('Cerita Tejakula · 0/4')
  await expect(stories).not.toContainText('Keranjang dari pesisir')
  await click(page, 'festival-' + Date.parse('2027-01-01T00:00:00+08:00') / 1000)
  await expect(page.locator('#festival')).toContainText('Tas · 0 singkong')
  await click(page, 'festival-hide')
  const join = page.locator('#fair .primary')
  await expect(join).toBeHidden()
  const contest = page.locator('#contest')
  await expect(contest.locator('button')).toBeHidden()
  await page.evaluate(() => localStorage.setItem('shift', '60000'))
  await contest.getByText('Nilai halaman sekarang').click()
  await expect(contest).toContainText('Pita Perak')
  await expect(contest).toContainText('Sudah dinilai')
  await join.click()
  await expect(page.locator('#fair')).toContainText('Sudah ikut')
  await click(page, 'fair-sea')
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await agenda.click()
  await expect(page.locator('#fair')).toContainText('Ikut 1 kali · Lampion Laut')
  await expect(page.locator('#fair')).toContainText('Tas · 1 bungkus')
  await expect(join).toBeHidden()
  await expect(page.locator('#festival')).toContainText('Pasang daun emas')
  await stories.getByText('Cerita Tejakula · 1/4').click()
  await stories.getByText('Januari · Keranjang dari pesisir').click()
  await expect(stories.getByText(/Pagi itu angin laut/)).toBeVisible()
  await expect(stories).not.toContainText('Cap di bengkel')
  await expect(contest).toContainText('Rekor 3/6')
  await click(page, 'contest-hide')
  await expect(contest).toContainText('Pasang pita di pintu')
  await click(page, 'fair-off')
  await expect(page.locator('#fair')).toContainText('Lampion dilepas')
  await click(page, 'balai')
  const hall = page.locator('#community')
  await hall.getByText('Sumbang 1 bungkus keripik dari tas').click()
  await expect(hall).toContainText('Berbagi keripik · +10 kerukunan')
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await agenda.click()
  await expect(hall).toContainText('Kamu sudah membantu')
  await expect(page.locator('#fair')).toContainText('Tas · 0 bungkus')
  await page.evaluate(() => localStorage.setItem('shift', String(8 * 86400000)))
  await expect(page.locator('#festival [data-time]')).toContainText('Buka dalam')
  await expect(stories).toContainText('Januari · Keranjang dari pesisir')
})
