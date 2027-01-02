import { test, expect, devices } from '@playwright/test'
test.use({ ...devices['Pixel 7'] })

test('touch furniture, transfer cassava, reload and cross the doorway', async ({ page }, info) => {
  const tap = async (key: string) => {
    await page
      .locator('[data-key="' + key + '"]')
      .last()
      .tap()
    await expect(page.locator('body')).not.toHaveClass(/busy/)
  }
  const pick = async (x: number, y: number, title: string) => {
    await page.touchscreen.tap(x, y)
    await expect(page.locator('main h1')).toHaveText(title)
  }
  await page.goto('/')
  await page.locator('[data-select=plot]').selectOption('18')
  await tap('claim')
  await tap('skip')
  await expect(page.locator('canvas')).toHaveAttribute('data-adult', 'female')
  await pick(176, 280, 'Kasur')
  await tap('spawn')
  await pick(259, 329, 'Keranjang panen')
  await page.screenshot({ path: info.outputPath('room.png'), scale: 'css' })
  await tap('take')
  await pick(276, 292, 'Tas & peti')
  await tap('store')
  await page.locator('[data-goal=teras]').tap()
  await tap('teras')
  await page.reload()
  await expect(page.locator('main')).toContainText('Buka peti · 6')
  await expect(page.locator('canvas')).toHaveAttribute('data-adult', 'female')
  await pick(276, 292, 'Tas & peti')
  await tap('withdraw')
  await page.reload()
  await expect(page.locator('main')).toContainText('Buka peti · 5')
  await expect(page.locator('canvas')).toHaveAttribute('data-adult', 'female')
  await page.keyboard.press('f')
  await expect(page.locator('main h1')).toHaveText('Kasur')
  await tap('return')
  await pick(276, 292, 'Tas & peti')
  await expect(page.locator('main')).toContainText('tas 1')
  await tap('deposit')
  // Doors work on arrival, without a question in between.
  await page.touchscreen.tap(153, 399)
  await expect(page.locator('#markers [data-key=go-enter]')).toBeVisible()
  await page.screenshot({ path: info.outputPath('yard.png'), scale: 'css' })
  const name = (await page.locator('#markers [data-key=go-enter]').boundingBox())!
  await page.touchscreen.tap(name.x + name.width / 2, name.y + name.height / 2)
  await expect(page.locator('#markers [data-key=go-exit]')).toBeVisible()
  await pick(176, 280, 'Kasur')
})
