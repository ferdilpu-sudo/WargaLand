import type { Snapshot } from '../home/state.ts'
import { Conflict, check, integer } from '../home/plan.ts'
import { current, execute, village } from './store.ts'
import { hash } from './codes.ts'
import { accountOf, link, pair, unlink } from './devices.ts'
import { redeem, registration } from './invites.ts'
export { VillageRoom } from './room.ts'
type Env = { DB: D1Database; ROOM: DurableObjectNamespace; REGISTRATION?: string }
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/
function json(data: unknown, status = 200, cookie?: string) {
  const headers = new Headers({ 'Cache-Control': 'no-store' })
  if (cookie) headers.set('Set-Cookie', cookie)
  return Response.json(data, { status, headers })
}
async function handle(req: Request, env: Env) {
  const db = env.DB
  const { origin, pathname, protocol } = new URL(req.url)
  const { socket, denied } = transport(req, origin, pathname)
  if (denied) return json({ error: 'Permintaan ditolak.' }, 403)
  const token = req.headers.get('cookie')?.match(/(?:^|;\s*)pulang=([a-f0-9-]+)(?:;|$)/)?.[1]
  const key = token && uuid.test(token) ? token : crypto.randomUUID()
  const device = await hash(key)
  const room = env.ROOM.get(env.ROOM.idFromName('tejakula'))
  if (socket) return upgrade(req, room, await accountOf(db, device), token === key)
  if (pathname === '/api/start') {
    const writer = crypto.randomUUID()
    const result = await room.fetch('https://room/start', {
      method: 'POST',
      headers: { 'X-Account': device, 'X-Writer': writer },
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
  return route(req, env, device, writer)
}
async function route(req: Request, env: Env, device: string, writer: string) {
  const db = env.DB
  const mode = registration(env.REGISTRATION)
  const auth = { account: await accountOf(db, device), writer }
  switch (new URL(req.url).pathname) {
    case '/api/state': {
      const renew = new URL(req.url).searchParams.get('offer') === 'new'
      return json({ state: await current(db, auth), ...(await village(db, auth.account, mode, renew)) })
    }
    case '/api/action':
      return json(await execute(db, auth, await command(req), mode))
    case '/api/pair':
      return json(await pair(db, auth))
    case '/api/link':
      return json(await link(db, device, auth, (await body(req))?.code))
    case '/api/invite':
      return json(await redeem(db, auth, (await body(req))?.code))
    case '/api/unlink':
      return json(await unlink(db, device, auth))
    default:
      return json({}, 404)
  }
}
async function body(req: Request) {
  const raw = await req.text()
  check(raw.length < 1200)
  return JSON.parse(raw)
}
async function command(req: Request) {
  const data = await body(req)
  check(typeof data?.id === 'string' && uuid.test(data.id) && typeof data.action === 'string')
  integer(data.version, Number.MAX_SAFE_INTEGER)
  return data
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
