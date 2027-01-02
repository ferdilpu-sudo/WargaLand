import { settleAgenda } from '../home/kitchen.ts'
import { now } from '../home/clock.ts'
import { exterior, pedestrian, type Frame } from '../home/street.ts'
import type { State } from '../home/state.ts'
import { current, enter } from './store.ts'
import type { Credentials } from './session.ts'
import { Conflict } from '../home/plan.ts'
import { registration, type Registration } from './invites.ts'

type Member = { socket: WebSocket; motion: ReturnType<typeof pedestrian> }
export class VillageRoom {
  private members = new Map<string, Member>()
  private timer?: ReturnType<typeof setInterval>
  private sequence = 0
  private db: D1Database
  private mode: Registration
  private context: DurableObjectState
  constructor(ctx: DurableObjectState, env: { DB: D1Database; REGISTRATION?: string }) {
    this.context = ctx
    this.db = env.DB
    this.mode = registration(env.REGISTRATION)
  }
  async fetch(request: Request) {
    const identity = request.headers.get('X-Account')!
    const writer = request.headers.get('X-Writer')!
    try {
      // Serialize handoffs and admission, including the D1 check.
      return await this.context.blockConcurrencyWhile(async () => {
        try {
          if (request.method === 'POST') {
            const { account, ...snapshot } = await enter(this.db, identity, writer, this.mode)
            this.remove(account, 4001)
            return Response.json(snapshot)
          }
          return await this.join({ account: identity, writer })
        } catch (e) {
          return new Response(null, { status: e instanceof Conflict ? 409 : 503 })
        }
      })
    } catch {
      return new Response(null, { status: 503 })
    }
  }
  private async join(auth: Credentials) {
    const s = await current(this.db, auth)
    if (!s.plot || !s.spawn) return new Response(null, { status: 403 })
    const rows = await this.db
      .prepare(
        "SELECT state FROM residents WHERE plot IS NOT NULL AND json_extract(state,'$.spawn')=1 ORDER BY plot",
      )
      .all<{ state: string }>()
    const homes = rows.results.map((r) => exterior(settleAgenda(JSON.parse(r.state) as State, now()))).filter(Boolean)
    this.remove(auth.account, 4001)
    const [client, socket] = Object.values(new WebSocketPair())
    const motion = pedestrian(s.plot, s.avatar === 'male', Date.now())
    const drop = () => {
      if (this.members.get(auth.account)?.socket === socket) this.remove(auth.account)
    }
    socket.accept()
    this.members.set(auth.account, { socket, motion })
    socket.addEventListener('close', drop)
    socket.addEventListener('error', drop)
    socket.addEventListener('message', (event) => {
      if (!motion.input(event.data, Date.now())) drop()
    })
    for (const { socket: peer } of this.members.values()) {
      if (peer === socket) peer.send(JSON.stringify({ homes, self: s.plot }))
      else peer.send(JSON.stringify({ homes }))
    }
    this.timer ??= setInterval(() => this.tick(), 200)
    return new Response(null, {
      status: 101,
      webSocket: client,
      headers: { 'Sec-WebSocket-Protocol': 'pulang' },
    })
  }
  private remove(account: string, code = 1000) {
    const m = this.members.get(account)
    if (!m) return
    this.members.delete(account)
    if (!this.members.size) {
      clearInterval(this.timer)
      this.timer = undefined
    }
    try {
      m.socket.close(code)
    } catch {
      /* already disconnected */
    }
  }
  private tick() {
    const now = Date.now()
    const frame: Frame = { seq: ++this.sequence, players: [] }
    for (const [key, m] of this.members) {
      if (m.motion.expired(now)) this.remove(key)
      else frame.players.push(m.motion.step(now))
    }
    const payload = JSON.stringify(frame)
    for (const [key, m] of this.members) {
      try {
        m.socket.send(payload)
      } catch {
        this.remove(key)
      }
    }
  }
}
