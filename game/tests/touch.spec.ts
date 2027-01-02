import { test, expect, devices, type CDPSession } from '@playwright/test'

test.use({ ...devices['Pixel 7'] })
async function gesture(cdp: CDPSession, points: number[][]) {
  for (const [index, xs] of points.entries()) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: index ? 'touchMove' : 'touchStart',
      touchPoints: xs.map((x, i) => ({ id: i + 1, x, y: 315 })),
    })
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

test('camera gestures cannot commit an edit, a deliberate tap can', async ({ page, context }) => {
  const cdp = await context.newCDPSession(page)
  const edits: unknown[] = []
  page.on('request', (r) => {
    if (!r.url().endsWith('/api/action')) return
    const body = r.postDataJSON()
    if (body.action === 'edit') edits.push(body.value)
  })
  await page.addInitScript(observeCamera)
  await page.goto('/')
  await page.waitForSelector('canvas[data-avatar=ready][data-kids=ready]')
  await page.locator('[data-key=claim]').tap()
  await expect(page.locator('main h1')).toHaveText('Atur rumah inti')
  const zoom = () => page.evaluate(() => Number(document.documentElement.dataset.zoom))
  const start = await zoom()
  expect(start).toBeGreaterThan(0)
  await gesture(cdp, [[127], [160], [195], [228], [246]])
  await expect(page.locator('body')).not.toHaveClass(/busy/)
  expect(edits).toEqual([])
  await gesture(cdp, [
    [156, 256],
    [146, 266],
    [136, 276],
    [126, 286],
  ])
  await expect.poll(zoom).toBeGreaterThan(start * 1.25)
  const pan = () => page.evaluate(() => Number(document.documentElement.dataset.pan))
  const before = await pan()
  expect(Number.isFinite(before)).toBeTruthy()
  await gesture(cdp, [
    [126, 286],
    [146, 306],
    [166, 326],
  ])
  await expect.poll(async () => Math.abs((await pan()) - before)).toBeGreaterThan(0.1)
  await page.locator('[data-key=camera]').tap()
  await expect.poll(zoom).toBeCloseTo(start)
  expect(edits).toEqual([])
  await page.touchscreen.tap(246, 315)
  await expect.poll(() => edits.length).toBe(1)
  await expect(page.locator('body')).not.toHaveClass(/busy/)
  const loaded = page.waitForResponse((r) => r.url().endsWith('/api/start'))
  await page.reload()
  expect((await (await loaded).json()).state.plan).toEqual(edits[0])
})

function observeCamera() {
  const proto = WebGL2RenderingContext.prototype
  const lookup = proto.getUniformLocation
  const views = new WeakSet<WebGLUniformLocation>()
  proto.getUniformLocation = function (program, name) {
    const loc = lookup.call(this, program, name)
    if (loc && name === 'viewMatrix') views.add(loc)
    return loc
  }
  const uniform = proto.uniformMatrix4fv
  proto.uniformMatrix4fv = function (location, transpose, v, ...rest) {
    // Track the gameplay orthographic projection, excluding the depth copy pass.
    if (v instanceof Float32Array && location && views.has(location))
      document.documentElement.dataset.pan = String(v[12])
    if (v instanceof Float32Array && v[10] < 0 && v[10] > -0.001 && v[15] === 1 && v[0] > 0) {
      document.documentElement.dataset.zoom = String(v[0])
    }
    uniform.call(this, location, transpose, v, ...rest)
  }
}
