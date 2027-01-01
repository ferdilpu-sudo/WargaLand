import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const seconds = Number(process.env.SECONDS_TO_TEST || 300)
const mobile = process.argv.includes('--mobile')
const viewport = mobile ? { width: 390, height: 844 } : { width: 1024, height: 600 }
const path = process.env.RESULT || (mobile ? 'tour-mobile' : 'tour-desktop')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({ viewport, hasTouch: mobile })
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'info') console.log(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const draw = gl.drawElements
    const uniform = gl.uniformMatrix4fv
    let matrix = ''
    const frames = []
    window.framesDrawn = frames
    gl.uniformMatrix4fv = function (location, transpose, values, ...rest) {
      matrix = values[0] + ',' + values[12] + ',' + values[14]
      return uniform.call(this, location, transpose, values, ...rest)
    }
    gl.drawElements = function (...args) {
      const result = draw.apply(this, args)
      if (this.canvas.dataset.houses && args[1] > 3000) {
        const stamp = document.timeline.currentTime
        if (frames.at(-1)?.stamp !== stamp)
          frames.push({ time: performance.now(), stamp, matrix, count: args[1] })
      }
      return result
    }
  })
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:8792')
  await page.waitForSelector('canvas[data-kids=ready]')
  await page.locator('nav [data-key=map]').click()
  await page.waitForSelector('canvas[data-atlas=ready]')
  await page.locator('[data-key=tour]').click()
  await page.waitForSelector('canvas[data-houses="30"]')
  await page.waitForTimeout(1100)
  await page.screenshot({ path: path + '.jpg' })
  console.log('Warmup', await page.evaluate(() => window.framesDrawn.length), errors.slice(0, 2))
  await page.waitForTimeout(1000)
  const data = await page.evaluate(async (seconds) => {
    const frames = window.framesDrawn
    frames.length = 0
    let report = 60
    const start = performance.now()
    while (!frames.length || frames.at(-1).time - frames[0].time < seconds * 1000) {
      await new Promise((resolve) => setTimeout(resolve, 250))
      if ((performance.now() - start) / 1000 > report) {
        console.info('elapsed', report, frames.length)
        report += 60
      }
      if (performance.now() - start > seconds * 1000 + 10000) throw Error('Missing WebGL frames')
    }
    const gl = document.querySelector('canvas').getContext('webgl2')
    return {
      frames,
      buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      renderer: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
    }
  }, seconds)
  const { frames, ...details } = data
  const intervals = frames.slice(1).map((f, i) => f.time - frames[i].time)
  const elapsed = frames.at(-1).time - frames[0].time
  const sorted = intervals.slice().sort((a, b) => a - b)
  const round = (x) => Math.round(x * 100) / 100
  const percentile = (p) => round(sorted[Math.ceil(p * sorted.length) - 1])
  const summary = {
    ...details,
    viewport,
    seconds: round(elapsed / 1000),
    frames: frames.length,
    triangles: frames[0].count / 3,
    cameraMatrices: new Set(frames.map((f) => f.matrix)).size,
    fps: round((1000 * intervals.length) / elapsed),
    medianMs: percentile(0.5),
    p95Ms: percentile(0.95),
    worstMs: percentile(1),
    errors,
  }
  console.log(summary)
  writeFileSync(path + '.json', JSON.stringify({ summary, intervals: intervals.map(round) }))
  assert.deepEqual(errors, [])
  assert.ok(summary.cameraMatrices > frames.length * 0.95, 'Camera not moving')
  if (summary.fps < 30) process.exitCode = 1
} finally {
  await browser.close()
}
