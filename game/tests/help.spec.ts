import { execFileSync } from 'node:child_process'
import { test, expect, type Page } from '@playwright/test'
import { click } from './click.ts'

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

test('Buku Warga tracks core stages and a terrace without crediting hired work', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/')
  await ready(page)
  await page.locator('[data-select=plot]').selectOption('11')
  for (const key of ['claim', 'review', 'confirm', 'mark']) await click(page, key)
  const agenda = () => page.locator('nav [data-key=agenda]').click()
  const skill = page.locator('#skills .skill').filter({ hasText: 'Pertukangan' })
  await agenda()
  await expect(page.locator('#construction')).toContainText('1/4 · Struktur')
  await expect(skill).toContainText('10 XP')
  await click(page, 'house')
  for (const key of ['assist', 'spawn', 'take', 'sell']) await click(page, key)
  await page.locator('[data-goal=teras]').click()
  await page.locator('#choose-goal').click()
  await expect(page.locator('main h1')).toHaveText('Rumahmu siap')
  sql("UPDATE residents SET state=json_set(state,'$.balance',55000) WHERE plot=12")
  await page.reload()
  await ready(page)
  await click(page, 'terrace')
  await page.getByLabel('Lantai').check()
  await click(page, 'build')
  sql("UPDATE works SET started=unixepoch()-130 WHERE plot=12 AND task=0")
  await page.reload()
  await ready(page)
  await agenda()
  await expect(page.locator('#construction')).toContainText('Rumah inti · 4/4')
  await expect(page.locator('#terrace-progress')).toContainText('Lantai · Tukang · selesai')
  await expect(skill).toContainText('10 XP')
  await click(page, 'terrace')
  await click(page, 'work-12-1')
  sql("UPDATE residents SET state=json_set(state,'$.job.ready',unixepoch()-1) WHERE plot=12")
  await page.reload()
  await ready(page)
  await agenda()
  await click(page, 'terrace')
  await click(page, 'finish')
  await agenda()
  await expect(page.locator('#terrace-progress')).toContainText('Teras · 2/3')
  await expect(skill).toContainText('20 XP')
})
