import { execFileSync } from 'node:child_process'
import { chromium, devices } from '@playwright/test'
import assert from 'node:assert/strict'

export async function target(mode, viewport, mobile) {
  if (mode === 'adb') return phone()
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  const page = await browser.newPage(mode === 'pixel' ? devices['Pixel 7'] : { viewport, hasTouch: mobile })
  return {
    page,
    close: () => browser.close(),
    platform: mode === 'pixel' ? 'Linux Chromium / Playwright Pixel 7 emulation' : 'Linux Chromium',
  }
}

function adb(...args) {
  return execFileSync('adb', args, { encoding: 'utf8', timeout: 10000 }).trim()
}

// Only use a dedicated test device. Do not stop Chrome or reset any app data.
async function phone() {
  try {
    assert.equal(adb('get-state'), 'device')
  } catch (error) {
    if (error.code === 'ENOENT')
      throw Error('ADB belum tersedia. Pasang Android Platform Tools pada komputer uji.')
    throw error
  }
  const property = (key) => adb('shell', 'getprop', key)
  const platform = 'Android ' + property('ro.build.version.release') + ' / ' + property('ro.product.model')
  const emulator = property('ro.kernel.qemu') === '1' || property('ro.boot.qemu') === '1'
  adb('reverse', '--no-rebind', 'tcp:8796', 'tcp:8796')
  let port, browser, page, cleanup
  async function close() {
    try {
      if (cleanup)
        await cleanup
          .send('Network.deleteCookies', { name: 'pulang', domain: '127.0.0.1', path: '/api' })
          .catch(() => {})
      if (page) await page.close().catch(() => {})
      if (browser) await browser.close()
    } finally {
      try {
        if (port) adb('forward', '--remove', 'tcp:' + port)
      } finally {
        adb('reverse', '--remove', 'tcp:8796')
      }
    }
  }
  try {
    port = adb('forward', 'tcp:0', 'localabstract:chrome_devtools_remote')
    browser = await chromium.connectOverCDP('http://127.0.0.1:' + port, { timeout: 15000 })
    const context = browser.contexts()[0]
    const cookies = await context.cookies('http://127.0.0.1:8796/api/start')
    assert.ok(!cookies.some((c) => c.name === 'pulang'), 'Gunakan profil khusus tanpa sesi Pulang lokal.')
    page = await context.newPage()
    cleanup = await context.newCDPSession(page)
    await page.bringToFront()
    assert.ok(
      await page.evaluate(() => /Android/.test(navigator.userAgent) && navigator.maxTouchPoints > 0),
      'Expected Android Chrome',
    )
    return { page, platform: platform + (emulator ? ' (emulator)' : ' (ADB)'), close }
  } catch (error) {
    await close()
    throw error
  }
}

export async function coldRuns(page, url, errors) {
  const { measure, throttle } = await import('./startup.ts')
  const cdp = await throttle(page)
  const runs = []
  async function sample(kind) {
    for (let i = 0; i < 3; i++) {
      const { drawnMs, interactiveMs } = await measure(page, cdp, kind, url)
      runs.push({ kind, drawnMs, interactiveMs })
      console.log('Cold', kind, drawnMs, interactiveMs)
      if (interactiveMs > 10000) errors.push('Cold start exceeded 10 seconds')
    }
  }
  await sample('female')
  await page.locator('nav [data-key=house]').click()
  await page.locator('#avatar').selectOption('1')
  await page.waitForSelector('canvas[data-adult=male]')
  for (const key of ['claim', 'skip', 'spawn']) await page.locator('[data-key=' + key + ']').click()
  await page.waitForSelector('[data-key=take]')
  await sample('male')
  const profile = await page.evaluate(() => ({
    viewport: { width: innerWidth, height: innerHeight },
    dpr: devicePixelRatio,
    touching: navigator.maxTouchPoints > 0,
    userAgent: navigator.userAgent,
  }))
  return { runs, ...profile, latencyMs: 150, mbps: 10, cacheDisabled: true }
}
