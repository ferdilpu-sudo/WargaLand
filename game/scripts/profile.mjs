// Development-only. Sample actual rendered frames, not empty requestAnimationFrame callbacks.
import { chromium } from '@playwright/test'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 600 } })
  await page.addInitScript(() => {
    const frames = []
    window.samples = frames
    const gl = WebGL2RenderingContext.prototype
    for (const method of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const draw = gl[method]
      gl[method] = function (...args) {
        const time = document.timeline.currentTime
        if (frames.at(-1)?.time !== time) frames.push({ time, calls: 0 })
        frames.at(-1).calls++
        return draw.apply(this, args)
      }
    }
  })
  await page.goto('http://127.0.0.1:8792')
  await page.waitForSelector('canvas[data-avatar=ready][data-atlas=ready]')
  const result = await page.evaluate(async () => {
    const readyMs = Math.round(performance.now())
    const start = window.samples.length
    while (window.samples.length < start + 21) {
      if (performance.now() - readyMs > 30000) throw Error('Insufficient frames')
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    const frames = window.samples.slice(start, start + 21)
    return {
      readyMs,
      fps: Math.round((20000 / (frames.at(-1).time - frames[0].time)) * 10) / 10,
      maxCalls: Math.max(...frames.slice(0, 20).map((f) => f.calls)),
      assetBytes: performance.getEntriesByType('resource').reduce((sum, e) => sum + e.encodedBodySize, 0),
    }
  })
  console.log(JSON.stringify(result))
} finally {
  await browser.close()
}
