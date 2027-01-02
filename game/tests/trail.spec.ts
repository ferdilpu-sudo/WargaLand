import { devices, expect, test } from '@playwright/test'
test.use({ ...devices['Pixel 7'] })

test('hold to inspect, cancel or follow a walkable path without saving edits', async ({
  page,
  context,
}, info) => {
  const cdp = await context.newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...xs: number[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: xs.map((x, i) => ({ id: i + 1, x, y: 345 })) })
  const changes: string[] = []
  page.on('request', (r) => {
    if (r.url().endsWith('/api/action')) changes.push(r.url())
  })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const canvas = page.locator('canvas'),
    label = page.locator('#route')
  await expect(canvas).toHaveAttribute('data-kids', 'ready')
  await touch('touchStart', 130)
  await expect(label).toContainText('Lepas untuk berjalan')
  await expect(canvas).toHaveAttribute('data-motion', 'idle')
  await expect(page.locator('main')).toBeHidden()
  await page.screenshot({ path: info.outputPath('trail.png'), scale: 'css' })
  await touch('touchStart', 130, 265)
  await expect(label).toBeHidden()
  await touch('touchEnd')
  await expect(canvas).toHaveAttribute('data-motion', 'idle')
  await expect(page.locator('main')).toBeVisible()
  await touch('touchStart', 42)
  await expect(label).toContainText('Pilih tujuan lain')
  await touch('touchEnd')
  await expect(label).toBeHidden()
  await touch('touchStart', 130)
  await expect(label).toBeVisible()
  await touch('touchMove', 245)
  await expect(label).toBeHidden()
  await touch('touchEnd')
  await expect(canvas).toHaveAttribute('data-motion', 'idle')
  await touch('touchStart', 130)
  await expect(label).toContainText('Lepas untuk berjalan')
  await touch('touchEnd')
  await expect(label).toBeHidden()
  await expect(canvas).toHaveAttribute('data-motion', 'walk')
  await expect(canvas).toHaveAttribute('data-motion', 'idle')
  await touch('touchStart', 130)
  await expect(label).toContainText('Pilih tujuan lain')
  await touch('touchCancel')
  await expect(label).toBeHidden()
  await page.keyboard.down('w')
  await expect(canvas).toHaveAttribute('data-motion', 'walk')
  await page.keyboard.up('w')
  await expect(canvas).toHaveAttribute('data-motion', 'idle')
  expect(errors).toEqual([])
  expect(changes).toEqual([])
})
