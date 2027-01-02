import { execFileSync } from 'node:child_process'
import { test, expect, type Page } from '@playwright/test'

const keeper = (...args: string[]) =>
  execFileSync(process.execPath, ['scripts/invite.ts', ...args, '--persist-to', process.env.PULANG_STORE!], {
    encoding: 'utf8',
  })
async function open(page: Page) {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/')
  await page.waitForSelector('canvas[data-avatar=ready]')
}

test('the keeper reserves a plot and the invited resident moves in', async ({ page }, info) => {
  const code = keeper('28', '--days', '2').match(/[2-9A-Z]{5}-[2-9A-Z]{5}/)![0]
  expect(() => keeper('28')).toThrow()
  expect(keeper('list')).toContain('Cempaka 08 · menunggu')
  // Show the screen of a village that only accepts invites. The server here stays open.
  await page.route('**/api/start', async (route) => {
    const response = await route.fetch()
    const body = await response.json()
    await route.fulfill({ response, json: { ...body, entry: 'invite', occupied: [] } })
  })
  await open(page)
  await expect(page.locator('main h1')).toHaveText('Kampung undangan')
  await expect(page.locator('[data-key=claim]')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('invite.png') })
  await page.unroute('**/api/start')

  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await expect(page.locator('[data-select=plot] option[value="27"]')).toBeDisabled()
  await page.getByText('Punya undangan?').click()
  const input = page.getByLabel('Kode undangan')
  await input.fill('AAAAA-AAAAA')
  await input.press('Enter')
  await expect(page.locator('#invite-form .status')).toContainText('Undangan salah')
  await input.fill(code)
  await page.getByRole('button', { name: 'Pakai undangan' }).click()
  await expect(page.locator('#invited-plot')).toHaveText('Cempaka 08')
  await expect(page.locator('[data-select=plot]')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('invited.png') })
  expect(keeper('list')).toContain('Cempaka 08 · kode dipakai')
  await page.locator('[data-key=claim]').click()
  await expect(page.locator('main h1')).toHaveText('Atur rumah inti')
  await expect(page.locator('main .tag')).toContainText('Cempaka 08')
  expect(() => keeper('revoke', '28')).toThrow()
  expect(keeper('list')).toContain('Cempaka 08 · rumah diklaim')
})
