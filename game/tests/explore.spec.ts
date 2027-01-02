import { execFileSync } from 'node:child_process'
import { test, expect } from '@playwright/test'
import { click } from './click.ts'

test('first arrival enters the private album and survives a return visit', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/')
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.locator('[data-select=plot]').selectOption('25')
  for (const key of ['claim', 'skip', 'spawn', 'take', 'sell']) await click(page, key)
  await page.getByRole('button', { name: 'Kebun', exact: true }).click()
  await page.locator('#choose-goal').click()
  for (let i = 0; i < 2; i++) {
    await expect(page.locator('main h1')).toHaveText('Rumahmu siap')
    await click(page, 'warung')
    await expect(page.locator('main h1')).toHaveText('Warung Bu Sari')
    await page.locator('nav [data-key=agenda]').click()
    await expect(page.locator('#skills .skill').filter({ hasText: 'Menjelajah' })).toContainText('10 XP')
    await expect(page.locator('#album summary')).toContainText('1/7 lokasi')
    await page.locator('#album summary').click()
    await expect(page.locator('#album li')).toContainText('Warung Bu Sari')
    await click(page, 'map')
    await expect(page.locator('#routes li')).toContainText('Warung Bu Sari')
    await expect(page.locator('#routes button')).toHaveCount(0)
    await page.reload()
    await page.waitForSelector('canvas[data-avatar=ready]')
  }
  const sql = `UPDATE residents SET state=json_set(state,'$.xp.exploration',50,
    '$.discoveries',json('{"well":1,"warung":2,"balai":3,"board":4,"ronda":5}')) WHERE plot=26`
  execFileSync(process.execPath, [
    'node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'pulang', '--local',
    '--persist-to', process.env.PULANG_STORE!, '--command', sql,
  ], { env: { ...process.env, WRANGLER_LOG_PATH: '.wrangler/logs', WRANGLER_SEND_METRICS: 'false' } })
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.locator('nav [data-key=map]').click()
  await expect(page.locator('#routes button')).toHaveCount(5)
  await click(page, 'route-warung')
  await expect(page.locator('#notice')).toHaveText('Tiba di Warung Bu Sari')
  await page.locator('nav [data-key=agenda]').click()
  await expect(page.locator('#skills .skill').filter({ hasText: 'Menjelajah' })).toContainText('50 XP')
})
