import type { Snapshot } from '../home/state.ts'
import { Conflict, check, integer } from '../home/plan.ts'
import { current, execute, occupied } from './store.ts'
export { VillageRoom } from './room.ts'
type Env = { DB: D1Database; ROOM: DurableObjectNamespace }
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
async function handle(req: Request, env: Env) {
  const db = env.DB
  const { origin, pathname, protocol } = new URL(req.url)
  const { socket, denied } = transport(req, origin, pathname)
  if (denied) return json({ error: 'Permintaan ditolak.' }, 403)
  const token = req.headers.get('cookie')?.match(/(?:^|;\s*)pulang=([a-f0-9-]+)(?:;|$)/)?.[1]
  const key = token && uuid.test(token) ? token : crypto.randomUUID()
  const account = await hash(key)
  const room = env.ROOM.get(env.ROOM.idFromName('tejakula'))
  if (socket) return upgrade(req, room, account, token === key)
  if (pathname === '/api/start') {
    const writer = crypto.randomUUID()
    const result = await room.fetch('https://room/start', {
      method: 'POST',
      headers: { 'X-Account': account, 'X-Writer': writer },
    })
    if (!result.ok) return json({ error: 'Koneksi kampung terputus.' }, 503)
    return json(
      { writer, ...(await result.json<Snapshot>()) },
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
      return await handle(req, env)
    } catch (e) {
      if (e instanceof Conflict) return json({ error: e.message }, 409)
      if (e instanceof SyntaxError) return json({ error: 'Format salah.' }, 400)
      console.error('Pulang request failed', e instanceof Error ? e.name : 'unknown')
      return json({ error: 'Penyimpanan belum tersedia.' }, 503)
    }
  },
}

function transport(req: Request, origin: string, pathname: string) {
  const socket =
    pathname === '/api/room' &&
    req.method === 'GET' &&
    req.headers.get('Upgrade')?.toLowerCase() === 'websocket'
  const denied =
    (!socket && req.method !== 'POST') ||
    req.headers.get('Origin') !== origin ||
    (!socket && req.headers.get('Content-Type') !== 'application/json')
  return { socket, denied }
}
function upgrade(req: Request, room: DurableObjectStub, account: string, token: boolean) {
  const [protocol, writer] = (req.headers.get('Sec-WebSocket-Protocol') ?? '').split(/,\s*/)
  if (!token || protocol !== 'pulang' || !uuid.test(writer)) return json({}, 401)
  const headers = new Headers(req.headers)
  headers.set('X-Account', account)
  headers.set('X-Writer', writer)
  return room.fetch(req.url, { headers })
}
