import { test, expect, type APIRequestContext } from '@playwright/test'
import { throttle, measure } from '../scripts/startup.ts'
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
for (const kind of ['female', 'male']) {
  test('cold start at 10 Mbps ' + kind, async ({ page, context }, info) => {
    if (kind === 'male') await returning(context.request, 25 - info.repeatEachIndex)
    const cdp = await throttle(page)
    const paths: string[] = []
    page.on('request', (request) => paths.push(new URL(request.url()).pathname))
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text())
    })
    const result = await measure(page, cdp, kind, '/')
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
