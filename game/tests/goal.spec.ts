import { test, expect } from '@playwright/test'

for (const mode of ['online', 'offline']) {
  test(mode + ' plan preview waits for confirmation and can change in Agenda', async ({ page }, info) => {
    await page.setViewportSize({ width: 360, height: 640 })
    const commands: string[] = []
    page.on('request', (r) => {
      if (r.url().endsWith('/api/action')) commands.push(r.postDataJSON().action)
    })
    if (mode === 'offline')
      await page.route('**/plan', (r) =>
        r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }),
      )
    await page.goto(mode === 'offline' ? '/plan' : '/')
    await page.waitForSelector('canvas[data-avatar=ready]')
    await page.locator('[data-select=plot]').selectOption('12')
    const click = async (key: string) => {
      await page.locator('main [data-key=' + key + ']').last().click()
      await expect(page.locator('body')).not.toHaveClass(/busy/)
    }
    for (const key of ['claim', 'skip', 'spawn', 'take', 'store']) await click(key)
    const teras = page.getByRole('button', { name: 'Teras', exact: true })
    const kebun = page.getByRole('button', { name: 'Kebun', exact: true })
    const confirm = page.locator('#choose-goal')
    const status = page.locator('#goal-status')
    await expect(confirm).toBeDisabled()
    const before = commands.length

    await teras.click()
    await expect(teras).toHaveAttribute('aria-pressed', 'true')
    await expect(status).toContainText('di depan pintu')
    await expect(confirm).toHaveText('Pilih teras')
    await expect(page.locator('main .tag span')).toHaveText('Pratinjau')
    await page.waitForTimeout(400)
    await page.screenshot({ path: info.outputPath('teras.png') })
    await kebun.click()
    await expect(teras).toHaveAttribute('aria-pressed', 'false')
    await expect(status).toContainText('enam tanaman singkong')
    await page.waitForTimeout(400)
    await page.screenshot({ path: info.outputPath('kebun.png') })
    expect(commands.length).toBe(before)

    // Previewing alone is not a choice.
    await page.reload()
    await page.waitForSelector('canvas[data-avatar=ready]')
    await expect(confirm).toBeDisabled()
    await kebun.press('Enter')
    await confirm.press('Enter')
    await expect(page.locator('main h1')).toHaveText('Rumahmu siap')
    await expect(page.locator('#notice')).toContainText('Tempat kebun ditandai')
    await page.waitForTimeout(400)
    await page.screenshot({ path: info.outputPath('saved.png') })

    await page.reload()
    await page.waitForSelector('canvas[data-avatar=ready]')
    await page.locator('nav [data-key=agenda]').click()
    await kebun.click()
    await expect(confirm).toBeDisabled()
    await expect(confirm).toHaveText('Kebun sudah dipilih')
    await teras.click()
    await confirm.click()
    await expect(page.locator('main')).toContainText('Rencana berikutnya, teras')
    await expect(page.locator('main')).toContainText('Buka peti · 6')
  })
}

test('enlarged plan choices stay inside a narrow panel', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(() => {
    const save = { avatar: 'female', version: 9, plot: 3, stage: 'goal', ridge: 0, paint: 0, spawn: true }
    const plan = { x: 4, z: 9, turn: 0, door: 2, frame: 0 }
    const items = { bag: 0, chest: 6, feast: 0, balance: 0, goal: null }
    localStorage.setItem('WargaLand.Pulang.offline.1', JSON.stringify({ ...save, ...items, plan }))
  })
  await page.route('**/narrow', (r) =>
    r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }),
  )
  await page.goto('/narrow')
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.locator('nav [data-key=bag]').click()
  await page.locator('#text-size').selectOption('largest')
  await page.locator('nav [data-key=house]').click()
  await page.getByRole('button', { name: 'Teras', exact: true }).click()
  // The house already touches the front setback.
  await expect(page.locator('#goal-status')).toContainText('di sisi rumah')
  const overflow = await page.evaluate(() =>
    [document.querySelector('main')!, ...document.querySelectorAll('main button')]
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.id || el.tagName),
  )
  expect(overflow).toEqual([])
})
