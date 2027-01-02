import { test, expect, type Page } from '@playwright/test'

const screens = [
  [320, 568],
  [360, 640],
  [320, 320],
  [499, 360],
  [500, 320],
  [720, 540],
  [721, 540],
  [1041, 640],
  [390, 844],
  [568, 320],
  [667, 375],
  [844, 390],
  [768, 1024],
  [1024, 600],
  [1280, 720],
  [2560, 1080],
  [1080, 2340],
]

async function audit(page: Page) {
  return page.evaluate(() => {
    const problems: string[] = []
    const hud = [...document.querySelectorAll<HTMLElement>('header, main, aside, nav')].filter(
      (el) => el.offsetWidth,
    )
    if (document.querySelector('main')!.clientHeight < 100) problems.push('panel too short')
    for (const [index, el] of hud.entries()) {
      const a = el.getBoundingClientRect()
      if (
        a.x < 0 ||
        a.y < 0 ||
        a.right > innerWidth + 1 ||
        a.bottom > innerHeight + 1 ||
        el.scrollWidth > el.clientWidth + 1
      )
        problems.push(el.tagName + ' overflow')
      for (const other of hud.slice(index + 1)) {
        const b = other.getBoundingClientRect()
        if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
          problems.push(el.tagName + ' intersects ' + other.tagName)
      }
    }
    document.querySelectorAll<HTMLElement>('button,select').forEach((button) => {
      if (!button.offsetWidth) return
      if (button.offsetWidth < 44 || button.offsetHeight < 44 || button.scrollWidth > button.clientWidth + 1)
        problems.push('control ' + (button.id || button.dataset.key || button.textContent?.slice(0, 14)))
    })
    return problems
  })
}
test('enlarged text reflows across devices and survives reload', async ({ page }, info) => {
  const url = 'http://127.0.0.1:8794/size-test'
  await page.route(url, (r) => r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }))
  await page.goto(url)
  await page.waitForSelector('canvas[data-avatar=ready]')
  const click = (key: string) =>
    page
      .locator('[data-key=' + key + ']')
      .last()
      .click()
  await click('bag')
  for (const mode of ['normal', 'large', 'largest']) {
    await page.locator('#text-size').selectOption(mode)
    await expect(page.locator('main p').first()).toHaveCSS(
      'font-size',
      ({ normal: '15px', large: '18.75px', largest: '22.5px' } as Record<string, string>)[mode],
    )
  }
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await expect(page.locator('html')).toHaveAttribute('data-text', 'largest')
  for (const stage of ['land', 'draft']) {
    for (const [width, height] of screens) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => document.fonts.ready.then(() => true))
      expect.soft(await audit(page), stage + ' ' + width).toEqual([])
      if (stage === 'land' || width === 320)
        await page.screenshot({ path: info.outputPath(stage + width + '.png') })
    }
    if (stage === 'land') {
      await page.setViewportSize({ width: 320, height: 568 })
      await click('claim')
      await expect(page.locator('main h1')).toHaveText('Atur rumah inti')
      await expect(page.locator('main h1')).toBeInViewport()
    }
  }
  await page.setViewportSize({ width: 568, height: 320 })
  await click('review')
  await click('confirm')
  await expect(page.locator('main h1')).toContainText('fondasi')
})
