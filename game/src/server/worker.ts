import { Conflict, check, integer } from '../home/plan.ts'
import { current, enter, execute, occupied } from './store.ts'
type Env = { DB: D1Database }
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/
function json(data: unknown, status = 200, cookie?: string) {
  const headers = new Headers({ 'Cache-Control': 'no-store' })
  if (cookie) headers.set('Set-Cookie', cookie)
  return Response.json(data, { status, headers })
}
async function hash(token: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('')
}
async function handle(req: Request, db: D1Database) {
  const { origin, pathname, protocol } = new URL(req.url)
  if (
    req.method !== 'POST' ||
    req.headers.get('Origin') !== origin ||
    req.headers.get('Content-Type') !== 'application/json'
  )
    return json({ error: 'Permintaan ditolak.' }, 403)
  const token = req.headers.get('cookie')?.match(/(?:^|;\s*)pulang=([a-f0-9-]+)(?:;|$)/)?.[1]
  const key = token && uuid.test(token) ? token : crypto.randomUUID()
  const account = await hash(key)
  if (pathname === '/api/start') {
    const writer = crypto.randomUUID()
    await enter(db, { account, writer })
    return json(
      { writer },
      200,
      `pulang=${key}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=31536000${protocol === 'https:' ? '; Secure' : ''}`,
    )
  }
  const writer = req.headers.get('X-Writer') ?? ''
  if (token !== key || !uuid.test(writer)) return json({ error: 'Muat ulang untuk masuk.' }, 401)
  const auth = { account, writer }
  if (pathname === '/api/state') return json({ state: await current(db, auth), occupied: await occupied(db) })
  if (pathname !== '/api/action') return json({}, 404)
  return json(await execute(db, auth, await command(req)))
}
async function command(req: Request) {
  const raw = await req.text()
  check(raw.length < 1200)
  const body = JSON.parse(raw)
  check(typeof body?.id === 'string' && uuid.test(body.id) && typeof body.action === 'string')
  integer(body.version, Number.MAX_SAFE_INTEGER)
  return body
}
export default {
  async fetch(req: Request, env: Env) {
    try {
      return await handle(req, env.DB)
    } catch (e) {
      if (e instanceof Conflict) return json({ error: e.message }, 409)
      if (e instanceof SyntaxError) return json({ error: 'Format salah.' }, 400)
      console.error('Pulang request failed', e instanceof Error ? e.name : 'unknown')
      return json({ error: 'Penyimpanan belum tersedia.' }, 503)
    }
  },
}
