import { test, expect, type Page } from '@playwright/test'
import { click } from './click.ts'

async function offline(page: Page, hour: number, firstHarvest: object, items: object) {
  await page.addInitScript(
    ({ hour, firstHarvest, items }) => {
      const real = Date.now
      const shift = (hour * 75 - ((real() / 1000) % 1800)) * 1000
      Date.now = () => real() + shift
      const key = 'WargaLand.Pulang.offline.1'
      if (localStorage.getItem(key)) return
      const save = { avatar: 'female', version: 9, plot: 3, stage: 'home', ridge: 0, paint: 0, spawn: true }
      const plan = { x: 4, z: 5, turn: 0, door: 2, frame: 0 }
      const stock = { bag: 0, chest: 0, feast: 0, balance: 0, goal: 'kebun', ...items }
      localStorage.setItem(key, JSON.stringify({ ...save, ...stock, plan, firstHarvest }))
    },
    { hour, firstHarvest, items },
  )
  await page.route('**/harjo', (r) =>
    r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }),
  )
  await page.goto('/harjo')
  await page.waitForSelector('canvas[data-avatar=ready]')
}

test('he remembers stored cassava and brings a flower pot', async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await offline(page, 7, { sold: 0, stored: 6, feast: 0, income: 0 }, { chest: 6 })
  await expect(page.locator('main [data-key=harjo]')).toHaveText('Pak Harjo · bengkel')
  await click(page, 'harjo')
  await expect(page.locator('#harjo-place')).toContainText('Di bengkel sampai 10.00')
  await expect(page.locator('main [data-key=host]')).toBeDisabled()
  await click(page, 'chat')
  await expect(page.locator('#harjo-line')).toContainText('Aku ada pot nganggur')
  await page.screenshot({ path: info.outputPath('harjo.png') })
  await click(page, 'gift')
  await expect(page.locator('main [data-key=gift]')).toHaveCount(0)
  await click(page, 'chat')
  await expect(page.locator('#harjo-line')).not.toContainText('pot nganggur')
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.waitForTimeout(600)
  await page.screenshot({ path: info.outputPath('pot.png') })
})

test('a reserved meal becomes an evening together and the next story', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await offline(page, 18, { sold: 4, stored: 0, feast: 2, income: 16000 }, { feast: 2 })
  await click(page, 'harjo')
  await click(page, 'chat')
  await expect(page.locator('#harjo-line')).toContainText('Sore nanti aku bawa alat masaknya')
  await click(page, 'host')
  await expect(page.locator('#notice')).toContainText('makan bersama')
  await click(page, 'chat')
  await expect(page.locator('#harjo-line')).toContainText('Tikar kemarin masih ada?')
})

test('cooking level 2 remembers side dish and serving after reload', async ({ page }) => {
  await offline(page, 18, { sold: 0, stored: 4, feast: 2, income: 0 }, { chest: 4, feast: 2, xp: { cooking: 40 } })
  await click(page, 'needs')
  await expect(page.locator('[data-key=cook-perkedel]')).toHaveCount(0)
  await click(page, 'cook')
  await click(page, 'cook-perkedel')
  await expect(page.locator('main')).toContainText('Terakhir disajikan · Perkedel singkong')
  await click(page, 'house')
  await click(page, 'harjo')
  await click(page, 'host-daun')
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await click(page, 'harjo')
  await expect(page.locator('main')).toContainText('Terakhir disajikan · Pincuk daun pisang')
  await expect(page.locator('[data-key=host-tampah]')).toBeDisabled()
})

test('daily invitation in Buku Warga follows friendship and survives reload', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await offline(page, 18, { sold: 4, stored: 0, feast: 2, income: 16000 }, {
    feast: 2, harjo: { closeness: 15, hosted: 0, day: 0, points: 0, topics: ['janji'] },
  })
  await page.locator('nav [data-key=agenda]').click()
  await expect(page.locator('#friend-card')).toContainText('Kenalan')
  await expect(page.locator('#invitation')).toHaveCount(0)
  await page.locator('#personal-goals summary').click()
  await expect(page.locator('[data-key=focus-bestFriend]')).toHaveCount(0)
  await click(page, 'focus-friend')
  await expect(page.locator('#active-goal')).toContainText('0/2')
  await expect(page.locator('#friend-goal')).toContainText('Sekarang sore')
  await page.locator('#friend-goal button').click()
  await click(page, 'host')
  await expect(page.locator('#invite-time')).toContainText('waktu perangkat')
  await page.locator('nav [data-key=agenda]').click()
  await expect(page.locator('#resume')).toContainText('Pak Harjo mengajakmu makan hari ini')
  await page.locator('#resume button').click()
  await click(page, 'dine')
  await expect(page.locator('[data-key=dine]')).toBeDisabled()
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.locator('nav [data-key=agenda]').click()
  await expect(page.locator('#friend-card')).toContainText('Pak Harjo · Teman')
  await expect(page.locator('#active-goal')).toContainText('Berteman dengan Pak Harjo · Tercapai')
  await expect(page.locator('#invite-time')).toContainText('Sudah makan bersama')
  await expect(page.locator('#resume')).not.toContainText('mengajakmu makan')
  await expect(page.locator('#invitation')).toContainText('Kenangan')
})

test('snack story returns to Pak Harjo and records Sahabat', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await offline(page, 12, { sold: 6, stored: 0, feast: 0, income: 24000 }, {
    chipBag: 1, harjo: { closeness: 45, hosted: 1, day: 0, points: 0, topics: ['jamuan'] },
  })
  const agenda = page.locator('nav [data-key=agenda]')
  const goal = page.locator('#friend-goal')
  await agenda.click()
  await page.locator('#personal-goals summary').click()
  await click(page, 'focus-bestFriend')
  await expect(goal).toContainText('tanpa tenggat')
  await goal.locator('button').click()
  await click(page, 'acceptSnack')
  await agenda.click()
  await goal.getByText('Bawa keripik ke balai').click()
  await click(page, 'shareSnack')
  await agenda.click()
  await expect(page.locator('#active-goal')).toContainText('1/2')
  await expect(goal).toContainText('ceritakan pertemuan')
  await goal.locator('button').click()
  await expect(page.locator('main .stats')).toContainText('Teman')
  await expect(page.locator('[data-key=portrait]')).toHaveCount(0)
  await expect(page.locator("[data-key=inviteGuest]")).toHaveCount(0)
  await click(page, 'finishSnack')
  await expect(page.locator('main .stats')).toContainText('Sahabat')
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.locator('nav [data-key=agenda]').click()
  await expect(page.locator('#active-goal')).toContainText('Menjadi Sahabat Pak Harjo · Tercapai')
  await expect(page.locator('#friend-card')).toContainText('Kudapan kerja bakti · Selesai')
  await expect(page.locator('#friend-card')).toContainText('Pak Harjo · Sahabat')
})

test('close friends carve a plate and keep the address across reload', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await offline(page, 7, { sold: 6, stored: 0, feast: 0, income: 24000 }, {
    harjo: { closeness: 50, hosted: 1, day: 0, points: 0, topics: [], snack: 'done' },
  })
  await click(page, 'harjo')
  await click(page, 'carve-flower')
  await expect(page.locator('#workshop')).toContainText('Terpasang · Kembang melati')
  await click(page, 'carve-wave')
  await expect(page.locator('[data-key=carve-wave]')).toBeDisabled()
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.locator('nav [data-key=agenda]').click()
  await expect(page.locator('#friend-card')).toContainText('Papan alamat · Ombak Tejakula')
  await expect(page.locator('#friend-card svg text')).toContainText('Melati')
})

test('private portrait downloads only on request and leaves the save unchanged', async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await offline(page, 7, { sold: 6, stored: 0, feast: 0, income: 24000 }, {
    harjo: { closeness: 50, hosted: 1, day: 0, points: 0, topics: [], snack: 'done', motif: 'flower' },
  })
  await click(page, 'harjo')
  await expect(page.locator('main [data-key=portrait]')).toBeVisible()
  const save = () => page.evaluate(() => localStorage.getItem('WargaLand.Pulang.offline.1'))
  const before = await save()
  await click(page, 'portrait')
  const preview = page.locator('#portrait img')
  await expect(preview).toBeVisible()
  await expect(preview).toHaveJSProperty('naturalWidth', 1024)
  await expect(preview).toHaveJSProperty('naturalHeight', 1120)
  const file = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Unduh PNG' }).click()
  await (await file).saveAs(info.outputPath('portrait.png'))
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await expect(page.locator('#portrait')).toHaveCount(0)
  expect(await save()).toBe(before)
})

test('private guest needs fresh permission every time and cannot touch stock', async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await offline(page, 7, { sold: 0, stored: 6, feast: 0, income: 0 }, {
    chest: 6, harjo: { closeness: 50, hosted: 1, day: 0, points: 0, topics: [], snack: 'done' },
  })
  const save = () => page.evaluate(() => localStorage.getItem('WargaLand.Pulang.offline.1'))
  const before = await save()
  await page.locator('nav [data-key=agenda]').click()
  const dialog = page.locator('#guest')
  await click(page, 'inviteGuest')
  await expect(dialog.locator('img')).toHaveCount(0)
  await dialog.getByText('Batal').click()
  await expect(dialog).toHaveCount(0)
  await click(page, 'inviteGuest')
  await dialog.getByText('Izinkan sekali').click()
  await expect(dialog.locator('img')).toBeVisible()
  await dialog.getByText('Usaha keripik').click()
  await expect(dialog).toContainText('biaya pasar')
  await page.screenshot({ path: info.outputPath('guest.png') })
  await dialog.getByText('Akhiri kunjungan').click()
  await expect(dialog).toHaveCount(0)
  await click(page, 'inviteGuest')
  await expect(dialog.getByText('Izinkan sekali')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  expect(await save()).toBe(before)
})

test('terrace celebration remembers its guest and meal without opening the house', async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await offline(page, 12, { sold: 6, stored: 0, feast: 0, income: 24000 }, {
    goal: 'teras', chipBag: 2, terrace: { started: 1, done: true, npc: [false, false, false] },
  })
  await click(page, 'terrace')
  await expect(page.locator('[data-key=celebrate-harjo-cassava]')).toBeDisabled()
  await click(page, 'celebrate-sari-chips')
  await expect(page.locator('#celebration')).toContainText('Keripik bersama Bu Sari')
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await click(page, 'terrace')
  await click(page, 'partyPhoto')
  await expect(page.locator('#portrait img')).toBeVisible()
  await page.screenshot({ path: info.outputPath('party.png') })
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await expect(page.locator('[data-key^=celebrate-]')).toHaveCount(0)
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('WargaLand.Pulang.offline.1')!))
  expect(s.chipBag).toBe(1)
  expect(s.harjo).toBeUndefined()
})
