import WebSocket from 'ws'
import assert from 'node:assert/strict'
import { once } from 'node:events'
const origin = 'http://127.0.0.1:8796'
async function provision(plot) {
  const headers = { Origin: origin, 'Content-Type': 'application/json' }
  async function post(api, body) {
    const r = await fetch(origin + '/api/' + api, { method: 'POST', headers, body: JSON.stringify(body) })
    assert.equal(r.status, 200, api + ' ' + plot + ' ' + r.status)
    return r
  }
  const r = await post('start', {})
  headers.Cookie = r.headers.get('set-cookie').split(';')[0]
  headers['X-Writer'] = (await r.json()).writer
  const plan = { x: 3 + (plot % 3), z: 3 + (plot % 5), turn: plot % 4, door: 1 + (plot % 2), frame: plot % 3 }
  const actions = [
    ['claim', plot],
    ['avatar', plot % 2 ? 'male' : 'female'],
    ['edit', plan],
    ['skip'],
    ['spawn'],
  ]
  for (const [version, [action, value = null]] of actions.entries()) {
    const state = await (await post('action', { action, value, id: crypto.randomUUID(), version })).json()
    assert.equal(state.plot, plot)
  }
  return new WebSocket(origin.replace('http', 'ws') + '/api/room', ['pulang', headers['X-Writer']], {
    origin,
    headers: { Cookie: headers.Cookie },
  })
}
export async function populate(page, errors) {
  const sockets = [],
    travel = new Map()
  let ticks = 0,
    last = 0,
    monitor = false,
    inputs = 0
  for (let i = 1; i < 30; i++) {
    const ws = await provision(i)
    sockets.push(ws)
    let n = 0
    ws.on('error', (e) => errors.push(e.message))
    ws.on('close', () => errors.push('bot disconnected ' + i))
    await once(ws, 'open')
    const timer = setInterval(() => {
      if (ws.readyState !== 1) return
      ws.send(++n + ',' + ((i - 1) % 10 < 5 ? 1 : -1) * (Math.floor(n / 10) % 2 ? -1 : 1))
      if (monitor) inputs++
    }, 500)
    ws.on('close', () => clearInterval(timer))
  }
  page.on('websocket', (ws) =>
    ws.on('framereceived', ({ payload }) => {
      const { players, seq } = JSON.parse(payload)
      if (!monitor || !players) return
      if (
        players.length !== 30 ||
        new Set(players.map((p) => p[0])).size !== 30 ||
        (last && last + 1 !== seq)
      )
        errors.push('gap at ' + seq)
      last = seq
      ticks++
      for (const [id, x] of players) {
        const t = travel.get(id) ?? { x, d: 0 }
        travel.set(id, { x, d: t.d + Math.abs(t.x - x) })
      }
    }),
  )
  return {
    start() {
      monitor = true
    },
    report(seconds) {
      const moved = [...travel.values()].filter((t) => t.d > seconds * 0.8).length
      if (moved !== 30 || ticks < seconds * 4) errors.push('Insufficient movement or snapshots')
      return { ticks, moved, botInputs: inputs }
    },
    stop() {
      monitor = false
      for (const ws of sockets) ws.close()
    },
  }
}
