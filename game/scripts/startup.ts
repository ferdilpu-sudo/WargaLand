import { expect, type Page, type CDPSession } from '@playwright/test'
import { readFileSync } from 'node:fs'
export async function throttle(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: 1250000,
    uploadThroughput: 1250000,
  })
  // Match the adult body draw at either LOD, ignoring the background and the child.
  await page.addInitScript(
    (models) => {
      const gl = WebGL2RenderingContext.prototype
      const draw = gl.drawElements
      let seen = false
      gl.drawElements = function (...args) {
        draw.apply(this, args)
        if (
          seen ||
          !models[(this.canvas as HTMLCanvasElement).dataset.adult === 'male' ? 'male' : 'female'].includes(
            args[1],
          ) ||
          (this.canvas as HTMLCanvasElement).dataset.avatar !== 'ready'
        )
          return
        seen = true
        requestAnimationFrame(() => {
          document.documentElement.dataset.rendered = String(Math.ceil(performance.now()))
        })
      }
    },
    { female: bodyIndices('female'), male: bodyIndices('male') },
  )
  return cdp
}
function bodyIndices(kind: string) {
  const b = readFileSync('dist/' + (kind === 'male' ? 'male' : 'warga') + '.glb')
  const gltf = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)))
  const body = gltf.meshes.find((m: { name: string }) => m.name.includes('body')).primitives[0]
  return [
    Number(gltf.accessors[body.indices].count),
    Buffer.from(body.extras.farIndices, 'base64').length / 2,
  ]
}
export async function measure(page: Page, cdp: CDPSession, kind: string, url: string) {
  await page.goto(url, { waitUntil: 'commit' })
  await page.waitForSelector('html[data-rendered]', { state: 'attached', timeout: 20000 })
  await expect(page.locator('canvas')).toHaveAttribute('data-adult', kind)
  await expect(page.locator(kind === 'male' ? '[data-key=take]' : '[data-key=claim]')).toBeVisible()
  const button = page.locator('nav [data-key=agenda]')
  await button.waitFor()
  const box = await button.boundingBox()
  if (!box) throw Error('Agenda unavailable')
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(page.locator('main h1')).toHaveText('Pulang')
  const result = await page.evaluate(() => ({
    drawnMs: Number(document.documentElement.dataset.rendered),
    interactiveMs: Math.ceil(performance.now()),
    requests: performance
      .getEntriesByType('resource')
      .map((entry) => {
        const e = entry as PerformanceResourceTiming
        return {
          path: new URL(e.name).pathname,
          start: Math.round(e.startTime),
          end: Math.round(e.responseEnd),
          bytes: e.transferSize,
        }
      })
      .filter((e) => e.bytes),
  }))
  return result
}
