import { test, expect } from '@playwright/test'
import { start } from '../src/home/state.ts'

test('offline HTML accepts a pre-avatar save and never contacts the API', async ({ page }) => {
  const requests: string[] = []
  const url = 'http://127.0.0.1:8794/offline'
  await page.context().setOffline(true)
  await page.route(url, (r) => r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }))
  page.on('request', (r) => {
    if (r.url().startsWith('http') && r.url() !== url) requests.push(r.url())
  })
  const previous = start()
  delete previous.avatar
  await page.addInitScript(
    (s) => {
      const key = 'WargaLand.Pulang.offline.1'
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(s))
    },
    { ...previous, stage: 'home', plot: 14, spawn: true, goal: 'kebun', chest: 3, balance: 12000 },
  )
  await page.goto(url)
  const canvas = page.locator('canvas')
  await expect(canvas).toHaveAttribute('data-adult', 'female')
  await page.locator('[data-key=bag]').click()
  await page.locator('#avatar').selectOption('1')
  await expect(canvas).toHaveAttribute('data-adult', 'male')
  await page.reload()
  await expect(canvas).toHaveAttribute('data-adult', 'male')
  await expect(page.locator('main')).toContainText('Buka peti · 3')
  await expect(page.locator('#cash')).toContainText('12.000')
  await page.locator('main .places summary').click()
  await page.locator('[data-key=interior]').click()
  await expect(canvas).toHaveAttribute('data-kids', 'ready')
  await page.locator('[data-key=map]').click()
  await expect(canvas).toHaveAttribute('data-atlas', 'ready')
  await page.locator('[data-key=tour]').click()
  await expect(canvas).toHaveAttribute('data-houses', '30')
  await page.getByRole('button', { name: 'Akhiri tur' }).click()
  await expect(page.locator('main')).toContainText('Buka peti · 3')
  await expect(page.locator('#cash')).toContainText('12.000')
  expect(requests).toEqual([])
})
