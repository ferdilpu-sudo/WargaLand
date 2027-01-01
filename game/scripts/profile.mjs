// Development-only. Sample actual rendered frames, not empty requestAnimationFrame callbacks.
import { chromium } from '@playwright/test'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 600 } })
  if (process.argv.includes('--mobile')) {
    await page.setViewportSize({ width: 390, height: 844 })
    const network = await page.context().newCDPSession(page)
    await network.send('Network.enable')
    await network.send('Network.setCacheDisabled', { cacheDisabled: true })
    await network.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: 1250000,
      uploadThroughput: 1250000,
    })
  }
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
  await page.waitForSelector('canvas[data-avatar=ready][data-kids=ready]')
  const result = await page.evaluate(async (n) => {
    const readyMs = Math.round(performance.now())
    await new Promise((resolve) => setTimeout(resolve, 1500))
    const start = window.samples.length
    while (window.samples.length < start + n + 1) {
      if (performance.now() - readyMs > 30000) throw Error('Insufficient frames')
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    const frames = window.samples.slice(start, start + n + 1)
    const durations = frames
      .slice(1)
      .map((f, i) => f.time - frames[i].time)
      .sort((a, b) => a - b)
    return {
      readyMs,
      samples: n,
      buffer: [document.querySelector('canvas').width, document.querySelector('canvas').height],
      medianMs: Math.round((durations[n / 2 - 1] + durations[n / 2]) / 2),
      p95Ms: Math.round(durations[Math.ceil(n * 0.95) - 1]),
      fps: Math.round(((1000 * n) / (frames.at(-1).time - frames[0].time)) * 10) / 10,
      maxCalls: Math.max(...frames.slice(0, n).map((f) => f.calls)),
      assetBytes: performance.getEntriesByType('resource').reduce((sum, e) => sum + e.encodedBodySize, 0),
    }
  }, 180)
  console.log(JSON.stringify(result))
} finally {
  await browser.close()
}
