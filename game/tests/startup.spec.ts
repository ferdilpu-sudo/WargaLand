import { test, expect, type Page, type APIRequestContext } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
async function returning(api: APIRequestContext, plot: number) {
  const origin = 'http://127.0.0.1:8794'
  const start = await api.post('/api/start', { headers: { Origin: origin }, data: {} })
  const { writer } = await start.json()
  const actions = [
    ['claim', plot],
    ['avatar', 'male'],
    ['skip', null],
    ['spawn', null],
  ]
  for (const [version, [action, value]] of actions.entries()) {
    const result = await api.post('/api/action', {
      headers: { Origin: origin, 'X-Writer': writer },
      data: { action, value, version, id: randomUUID() },
    })
    expect(result.ok()).toBeTruthy()
  }
}
async function throttle(page: Page, kind: string) {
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
  await page.addInitScript((counts) => {
    const gl = WebGL2RenderingContext.prototype
    const draw = gl.drawElements
    let seen = false
    gl.drawElements = function (...args) {
      draw.apply(this, args)
      if (seen || !counts.includes(args[1]) || (this.canvas as HTMLCanvasElement).dataset.avatar !== 'ready')
        return
      seen = true
      requestAnimationFrame(() => {
        document.documentElement.dataset.rendered = String(Math.ceil(performance.now()))
      })
    }
  }, bodyIndices(kind))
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
for (const kind of ['female', 'male']) {
  test('cold start at 10 Mbps ' + kind, async ({ page, context }, info) => {
    if (kind === 'male') await returning(context.request, 25 - info.repeatEachIndex)
    await throttle(page, kind)
    const paths: string[] = []
    page.on('request', (request) => paths.push(new URL(request.url()).pathname))
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text())
    })
    await page.goto('/', { waitUntil: 'commit' })
    await page.waitForSelector('html[data-rendered]', { state: 'attached', timeout: 20000 })
    await expect(page.locator('canvas')).toHaveAttribute('data-adult', kind)
    await expect(page.locator(kind === 'male' ? '[data-key=take]' : '[data-key=claim]')).toBeVisible()
    await page.locator('nav [data-key=agenda]').tap()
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
    console.log('COLD', JSON.stringify({ kind, ...result }))
    expect(errors).toEqual([])
    expect(paths.filter((p) => p.startsWith('/api/'))).toEqual(['/api/start'])
    expect(paths.filter((p) => p === '/warga.glb' || p === '/male.glb')).toEqual([
      kind === 'male' ? '/male.glb' : '/warga.glb',
    ])
    expect(paths.some((p) => p.endsWith('.bin') || p === '/bali.jpg')).toBeFalsy()
    if (kind === 'male') expect(paths).not.toContain('/kids.glb')
    expect(result.interactiveMs).toBeLessThanOrEqual(10000)
  })
}
