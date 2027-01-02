import { execFileSync } from 'node:child_process'
import { test, expect, type Page } from '@playwright/test'

const click = async (page: Page, key: string) => {
  await page.locator(`main [data-key=${key}]`).last().click()
  await expect(page.locator('body')).not.toHaveClass(/busy/)
}
const ready = (page: Page) => page.waitForSelector('canvas[data-avatar=ready]')
const sql = (command: string) =>
  execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'pulang', '--local',
    '--persist-to', process.env.PULANG_STORE!, '--command', command], { stdio: 'pipe' })

async function settle(page: Page, plot: number) {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/')
  await ready(page)
  await page.locator('[data-select=plot]').selectOption(String(plot - 1))
  for (const key of ['claim', 'skip', 'spawn', 'take', 'sell']) await click(page, key)
  await page.getByRole('button', { name: 'Teras', exact: true }).click()
  await page.locator('#choose-goal').click()
  await expect(page.locator('main h1')).toHaveText('Rumahmu siap')
}

test('two accounts complete a terrace together', async ({ page, browser }, info) => {
  const helper = await (await browser.newContext({ baseURL: info.project.use.baseURL })).newPage()
  await settle(page, 14)
  await settle(helper, 15)
  // Earning the remaining money takes two harvests, so this test adds it directly.
  sql(`UPDATE residents SET state=json_set(state,'$.balance',55000) WHERE plot=14`)
  await page.reload()
  await ready(page)
  await click(page, 'terrace')
  await page.getByLabel('Tiang').check()
  await click(page, 'build')
  await click(page, 'dismiss-1')
  await click(page, 'welcomeOn')
  await click(page, 'work-14-0')

  await expect(helper.locator('main [data-key=help]')).toHaveText(/Bantu tetangga/)
  await click(helper, 'help')
  await expect(helper.locator('main h2')).toHaveText('Teras Kenanga 04')
  await expect(helper.locator('.works li').first()).toContainText('Dikerjakan warga lain')
  await expect(helper.locator('main [data-key^=hire], main [data-key=open]')).toHaveCount(0)
  await helper.screenshot({ path: info.outputPath('help.png') })

  await expect(page.locator('main [data-key=finish]')).toBeEnabled({ timeout: 50000 })
  await click(page, 'finish')
  // The helper's page notices by itself.
  await expect(helper.locator('main [data-key=work-14-1]')).toBeVisible({ timeout: 30000 })
  for (const task of [1, 2]) {
    await click(helper, 'work-14-' + task)
    await expect(helper.locator('main [data-key=finish]')).toBeEnabled({ timeout: 50000 })
    await click(helper, 'finish')
    await expect(helper.locator('#harmony')).toHaveText('10')
  }
  // So does the owner's.
  await expect(page.locator('main [data-key=open]')).toBeVisible({ timeout: 30000 })
  await click(page, 'open')
  await expect(page.locator('main h1')).toHaveText('Terasmu sudah jadi')
  await expect(page.locator('#cash')).toHaveText('Rp5.000')
  await helper.context().close()
})
