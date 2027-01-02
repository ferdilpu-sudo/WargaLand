import { execFileSync } from 'node:child_process'
import { test, expect, type Page } from '@playwright/test'
import { click } from './click.ts'

async function settle(page: Page, index: number) {
  await page.goto('/')
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.locator('[data-select=plot]').selectOption(String(index))
  for (const key of ['claim', 'skip', 'spawn', 'take', 'sell']) await click(page, key)
  await page.getByRole('button', { name: 'Kebun', exact: true }).click()
  await page.locator('#choose-goal').click()
  await expect(page.locator('main h1')).toHaveText('Rumahmu siap')
}
function seed(sql: string) {
  execFileSync(
    process.execPath,
    [
      'node_modules/wrangler/bin/wrangler.js',
      'd1',
      'execute',
      'pulang',
      '--local',
      '--persist-to',
      process.env.PULANG_STORE!,
      '--command',
      sql,
    ],
    { stdio: 'pipe' },
  )
}
async function reload(page: Page) {
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
}
test('cook online, sell while away, buyer and seller recover their receipts', async ({
  page,
  browser,
}, info) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await settle(page, 26)
  seed("UPDATE residents SET state=json_set(state,'$.orders',1,'$.chest',2,'$.xp.trading',40) WHERE plot=27")
  await reload(page)
  await click(page, 'warung')
  await click(page, 'buyOil')
  await page.locator('nav [data-key=agenda]').click()
  await click(page, 'makeChips')
  await expect(page.locator('main')).toContainText('Disisihkan')
  seed("UPDATE residents SET state=json_set(state,'$.batch.due',unixepoch()-1) WHERE plot=27")
  await reload(page)
  await page.locator('nav [data-key=bag]').click()
  await expect(page.locator('#shelf-labels')).toHaveCount(0)
  await click(page, 'takeChips')
  await page.locator('nav [data-key=house]').click()
  await click(page, 'warung')
  await expect(page.locator('#consign output')).toContainText('Rp14.250')
  await page.locator('#packs').fill('1')
  await expect(page.locator('#consign output')).toContainText('Rp7.125')
  await click(page, 'listChips')
  await expect(page.locator('#board')).toContainText('Mejamu · 1 bungkus')
  await page.goto('about:blank')
  const visitor = await browser.newContext({ baseURL: info.project.use.baseURL })
  const buyer = await visitor.newPage()
  await settle(buyer, 27)
  await click(buyer, 'warung')
  const buy = buyer.locator('[data-key^="pack-27-"]')
  await buy.click()
  await expect(buyer.locator('#cash')).toHaveText('Rp16.500')
  await reload(buyer)
  await click(buyer, 'warung')
  await expect(buyer.locator('#board')).toContainText('Pembelian keripik terakhir')
  await visitor.close()
  await page.goto('/')
  await page.waitForSelector('canvas[data-avatar=ready]')
  await expect(page.locator('#cash')).toHaveText('Rp29.125')
  await click(page, 'warung')
  await expect(page.locator('#board')).toContainText('masuk Rp7.125')
  await page.locator('#margins summary').click()
  await expect(page.locator('#margins li')).toContainText('Laba Rp1.725')
  await expect(page.locator('#margins li')).toContainText('bahan Rp5.400')
  await page.locator('#board p').filter({ hasText: 'Terjual terakhir' }).scrollIntoViewIfNeeded()
  await page.screenshot({ path: info.outputPath('sale.png') })
  await page.locator('nav [data-key=bag]').click()
  await expect(page.locator('#shelf-labels')).toContainText('Muat 3 kali produksi')
})

test('Agenda queues watering, cooking and automatic posting at the selected price', async ({ page }) => {
  await settle(page, 23)
  seed(`UPDATE residents SET state=json_set(state,'$.orders',1,'$.chest',2,'$.oil',1,
    '$.garden',json('[{"planted":100,"watered":false}]')) WHERE plot=24`)
  await reload(page)
  await page.locator('nav [data-key=agenda]').click()
  await page.locator('#watering input').check()
  await click(page, 'scheduleWater')
  await page.locator('#auto-unit').fill('8000')
  await click(page, 'makeAndList')
  await expect(page.locator('main')).toContainText('Titip 2 bungkus × Rp8.000')
  seed(`UPDATE residents SET state=json_set(state,'$.watering[0].due',1,
    '$.batch.due',601,'$.batch.auto.due',901) WHERE plot=24`)
  await reload(page)
  await click(page, 'warung')
  await expect(page.locator('#board')).toContainText('Mejamu · 2 bungkus × Rp8.000')
  await page.locator('nav [data-key=agenda]').click()
  await expect(page.locator('#chip-report')).toContainText('Terjual 0/2 · Di meja 2')
  await expect(page.locator('#skills .skill').filter({ hasText: 'Memasak' })).toContainText('3 XP')
})

test('level four stall survives reload and shows open and closed on the street', async ({ page }) => {
  await settle(page, 21)
  seed("UPDATE residents SET state=json_set(state,'$.orders',5,'$.chipBag',1) WHERE plot=22")
  await reload(page)
  await click(page, 'warung')
  await click(page, 'installStall')
  await click(page, 'listChips')
  await reload(page)
  async function street(status: string) {
    await page.locator('nav [data-key=map]').click()
    await click(page, 'live')
    await expect(page.locator('#street-stalls')).toContainText('Keripik · Kavling 22 · ' + status)
    await click(page, 'house')
  }
  await street('Buka')
  await click(page, 'warung')
  await click(page, 'returnChips')
  await street('Tutup')
})

test('street shopper buys the last pack while stall owner is away', async ({ page, browser }, info) => {
  await settle(page, 19)
  seed("UPDATE residents SET state=json_set(state,'$.orders',5,'$.chipBag',1) WHERE plot=20")
  await reload(page)
  await click(page, 'warung')
  await click(page, 'installStall')
  await page.locator('nav [data-key=house]').click()
  await click(page, 'stalls')
  await click(page, 'listChips')
  await expect(page.locator('#home-stalls')).toContainText('Lapakmu · 1 bungkus')
  await page.goto('about:blank')
  const visitor = await browser.newContext({ baseURL: info.project.use.baseURL })
  const buyer = await visitor.newPage()
  await settle(buyer, 20)
  await buyer.locator('nav [data-key=map]').click()
  await click(buyer, 'live')
  await expect(buyer.locator('#street-stalls')).toContainText('Kavling 20 · Buka')
  await click(buyer, 'stalls')
  await buyer.locator('#home-stalls [data-key^="pack-20-"]').click()
  await expect(buyer.locator('#home-stalls')).toContainText('Pembelian keripik terakhir · Kavling 20')
  await expect(buyer.locator('#home-stalls [data-key^="pack-20-"]')).toHaveCount(0)
  await expect(buyer.locator('#cash')).toHaveText('Rp16.500')
  await visitor.close()
  await page.goto('/')
  await expect(page.locator('#cash')).toHaveText('Rp31.125')
  await expect(page.locator('[data-key=stalls]')).toContainText('Tutup')
})

test('fifth order delivered from the kitchen unlocks the home stall', async ({ page }) => {
  await settle(page, 17)
  seed("UPDATE residents SET state=json_set(state,'$.orders',4,'$.chipBag',2) WHERE plot=18")
  await reload(page)
  await click(page, 'warung')
  await expect(page.locator('#board')).toContainText('4/5')
  await click(page, 'acceptKitchen')
  await expect(page.locator('[data-key=installStall]')).toHaveCount(0)
  await click(page, 'deliverKitchen')
  await expect(page.locator('#cash')).toHaveText('Rp39.000')
  await expect(page.locator('#board')).toContainText('Kebun 4 · Dapur 1')
  await click(page, 'installStall')
  await reload(page)
  await expect(page.locator('[data-key=stalls]')).toContainText('Tutup')
})

test('Buku Warga remembers a private focus and credits an order completed while focused elsewhere', async ({ page }) => {
  await settle(page, 15)
  seed("UPDATE residents SET state=json_set(state,'$.chipBag',2) WHERE plot=16")
  await reload(page)
  const agenda = () => page.locator('nav [data-key=agenda]').click()
  const choose = async (goal: string) => {
    await page.locator('#book > details > summary').click()
    await click(page, 'focus-' + goal)
  }
  await agenda()
  await choose('stall')
  await reload(page)
  await agenda()
  await expect(page.locator('#book strong')).toContainText('0/5')
  await page.locator('#book [data-key=warung]').click()
  await click(page, 'acceptKitchen')
  await click(page, 'deliverKitchen')
  await agenda()
  await expect(page.locator('#book strong')).toContainText('1/5')
  await expect(page.locator('#skills .skill').filter({ hasText: 'Berdagang' })).toContainText('10 XP')
  await choose('kitchen')
  await expect(page.locator('#book strong')).toContainText('Tercapai')
  await click(page, 'focus-clear')
  await expect(page.locator('#book strong')).toHaveCount(0)
})

test('farming level two saves a planting pattern across reload', async ({ page }) => {
  await settle(page, 13)
  seed(`UPDATE residents SET state=json_set(state,'$.xp',json('{"farming":40}'),
    '$.garden',json('[{"planted":1,"watered":true},null,null,null,null,null]')) WHERE plot=14`)
  await reload(page)
  await click(page, 'garden')
  await click(page, 'plant2')
  await click(page, 'savePattern')
  await click(page, 'harvest0')
  await reload(page)
  await click(page, 'garden')
  await expect(page.locator('#pattern')).toContainText('Petak tersimpan · 1, 3')
  await click(page, 'plantPattern')
  await expect(page.locator('[data-key=plantPattern]')).toBeDisabled()
  await page.locator('nav [data-key=agenda]').click()
  const skill = page.locator('#skills .skill').filter({ hasText: 'Bertani' })
  await expect(skill).toContainText('Tingkat 2')
  await expect(skill).toContainText('70 XP')
})

test('event board publishes only on consent and allows withdrawal', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await settle(page, 11)
  const start = Date.parse('2024-01-06T18:00:00+08:00') / 1000
  seed(`UPDATE residents SET state=json_set(state,'$.fair',json('{"start":${start},"count":1,"lantern":"sea"}')) WHERE plot=12`)
  await reload(page)
  const agenda = page.locator('nav [data-key=agenda]')
  await agenda.click()
  const board = page.locator('#memories')
  await expect(board).toContainText('Pribadi · Kenanga 02')
  await expect(board.locator('li')).toHaveCount(0)
  await click(page, 'memory-share-' + start)
  await expect(board.locator('li')).toContainText('Kenanga 02')
  await reload(page)
  await agenda.click()
  await expect(board).toContainText('Diizinkan')
  await click(page, 'memory-hide-' + start)
  await expect(board).toContainText('Pribadi')
  await expect(board.locator('li')).toHaveCount(0)
  const season = Date.parse('2024-01-01T00:00:00+08:00') / 1000
  seed(`UPDATE residents SET state=json_set(state,'$.festival',json('{"start":${season},"count":1,"visible":false}'),
    '$.community',json('{"start":${start},"task":"food","count":1,"points":10}'),
    '$.contest',json('{"start":${start},"score":3,"best":6,"visible":false}'),
    '$.fair',json('{"start":${start},"count":1,"lantern":"sea","shared":true}')) WHERE plot=12`)
  await reload(page)
  await agenda.click()
  await expect(board).toContainText('Festival panen · Pribadi')
  await expect(board.locator('li')).toHaveCount(1)
  await click(page, 'memory-festival-share-' + season)
  await expect(board.locator('li')).toHaveCount(2)
  await reload(page)
  await agenda.click()
  await expect(board.locator('li').last()).toContainText('Festival panen')
  await expect(page.locator('#festival')).toContainText('Pasang daun emas')
  await click(page, 'memory-festival-hide-' + season)
  await expect(board.locator('li')).toHaveCount(1)
  await expect(board.locator('li')).toContainText('Pasar malam')
  await expect(board).toContainText('Lomba halaman · Pribadi')
  await click(page, 'memory-contest-share-' + start)
  await expect(board.locator('li')).toHaveCount(2)
  await click(page, 'memory-hide-' + start)
  await reload(page)
  await agenda.click()
  await expect(board.locator('li')).toHaveCount(1)
  await expect(board.locator('li')).toContainText('Lomba halaman')
  await expect(board).not.toContainText('Emas')
  await expect(page.locator('#contest')).toContainText('Pasang pita di pintu')
  await click(page, 'memory-contest-hide-' + start)
  await expect(board.locator('li')).toHaveCount(0)
  await expect(board).toContainText('Kerja bakti balai · Pribadi')
  await click(page, 'memory-community-share-' + start)
  await reload(page)
  await agenda.click()
  await expect(board.locator('li')).toHaveText('Kerja bakti balai · Kenanga 02 · 6 Januari 2024')
  await expect(page.locator('#community')).toContainText('Total ikut 1 kali')
  await click(page, 'memory-community-hide-' + start)
  await expect(board.locator('li')).toHaveCount(0)
})
