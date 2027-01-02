import { target, coldRuns } from './android.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const seconds = Number(process.env.SECONDS_TO_TEST || 300)
const mobile = process.argv.includes('--mobile')
const viewport = mobile ? { width: 390, height: 844 } : { width: 1024, height: 600 }
const mode = process.argv.includes('--adb') ? 'adb' : process.argv.includes('--pixel') ? 'pixel' : null
const path = process.env.RESULT || (mode ? 'android-' + mode : mobile ? 'tour-mobile' : 'tour-desktop')
if (mode) assert.ok(process.env.ACTIVE === '1' && process.env.BASE_URL === 'http://127.0.0.1:8796')
assert.ok(Number.isFinite(seconds) && seconds >= 3)
const { page, close, platform } = await target(mode, viewport, mobile)
let load
try {
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'info') console.log(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  if (process.env.ACTIVE === '1') load = await (await import('./players.mjs')).populate(page, errors)
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const draw = gl.drawElements
    let stampPeople, people, triangles
    const instances = gl.drawElementsInstanced
    gl.drawElementsInstanced = function (...args) {
      stampPeople = document.timeline.currentTime
      people = args[4]
      triangles = (args[1] * args[4]) / 3
      const f = frames.at(-1)
      if (f && f.stamp === stampPeople) {
        f.people = people
        f.walkers = triangles
      }
      return instances.apply(this, args)
    }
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
          frames.push({
            time: performance.now(),
            stamp,
            matrix,
            count: args[1],
            people: stampPeople === stamp ? people : 0,
            walkers: stampPeople === stamp ? triangles : 0,
            pixels: this.drawingBufferWidth * this.drawingBufferHeight,
          })
      }
      return result
    }
  })
  const cold = mode ? await coldRuns(page, process.env.BASE_URL, errors) : undefined
  if (!mode) {
    await page.goto(process.env.BASE_URL || 'http://127.0.0.1:8792')
    await page.waitForSelector('canvas[data-kids=ready]')
    if (load) {
      for (const key of ['claim', 'skip', 'spawn'])
        await page.locator('[data-key=' + key + ']').click({ timeout: 10000 })
      await page.waitForSelector('[data-key=take]')
    }
  }
  await page.locator('nav [data-key=map]').click()
  await page.waitForSelector('canvas[data-atlas=ready]')
  await page.locator(load ? '[data-key=live]' : '[data-key=tour]').click()
  if (load) {
    await page.waitForSelector('canvas[data-online="30"]', { timeout: 12000 })
    await page.locator('[data-key=west]').click()
    await page.evaluate(() => {
      let left = true
      setInterval(() => {
        left = !left
        document.querySelector(left ? '[data-key=west]' : '[data-key=east]').click()
      }, 5000)
    })
  }
  await page.waitForSelector('canvas[data-houses="30"]')
  await page.waitForTimeout(1100)
  await page.screenshot({ path: path + '.jpg' })
  console.log('Warmup', await page.evaluate(() => window.framesDrawn.length), errors.slice(0, 2))
  await page.waitForTimeout(1000)
  load?.start()
  const data = await page.evaluate(async (seconds) => {
    if (document.hidden) throw Error('Tab not in foreground')
    let hidden = false
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) hidden = true
    })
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
      if (hidden) throw Error('Test interrupted by backgrounding')
      if (performance.now() - start > seconds * 1000 + 10000) throw Error('Missing WebGL frames')
    }
    const gl = document.querySelector('canvas').getContext('webgl2')
    return {
      frames,
      buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      renderer: gl.getParameter(
        gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER,
      ),
    }
  }, seconds)
  const { frames, ...details } = data
  const intervals = frames.slice(1).map((f, i) => f.time - frames[i].time)
  const elapsed = frames.at(-1).time - frames[0].time
  const sorted = intervals.slice().sort((a, b) => a - b)
  const round = (x) => Math.round(x * 100) / 100
  const percentile = (p) => round(sorted[Math.ceil(p * sorted.length) - 1])
  const active = load?.report(seconds)
  if (active) {
    active.fullFrames = frames.filter((f) => f.people === 30).length
    if (active.fullFrames !== frames.length) errors.push('Missing crowd draw')
  }
  const summary = {
    active,
    ...details,
    platform,
    cold,
    viewport: cold?.viewport ?? viewport,
    seconds: round(elapsed / 1000),
    frames: frames.length,
    triangles: frames[0].count / 3 + frames[0].walkers,
    bufferPixelRange: [Math.min(...frames.map((f) => f.pixels)), Math.max(...frames.map((f) => f.pixels))],
    cameraMatrices: new Set(frames.map((f) => f.matrix)).size,
    fps: round((1000 * intervals.length) / elapsed),
    secondsBelow30: Array.from({ length: Math.floor(elapsed / 1000) }, (_, i) => i).filter(
      (i) => frames.filter((f) => Math.floor((f.time - frames[0].time) / 1000) === i).length < 30,
    ).length,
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
  load?.stop()
  await close()
}
