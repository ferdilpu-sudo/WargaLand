import { setClock } from './home/clock.ts'
import { isBuild, setProjects } from './home/terrace.ts'
import { isTrade, setShop } from './home/warung.ts'
import type { Command, Snapshot, State } from './home/state.ts'
export class Refused extends Error {
  name = 'Refused'
}
function connection() {
  let writer = ''
  async function post<T>(path: string, data?: unknown): Promise<T> {
    const res = await fetch('/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Writer': writer },
      body: JSON.stringify(data ?? {}),
      signal: AbortSignal.timeout(8500),
    })
    if (res.status >= 500) throw new Error('server')
    const value = await res.json()
    if (!res.ok) throw new Refused((value as { error: string }).error)
    return value as T
  }
  let first: Promise<Snapshot> | undefined
  async function login(): Promise<Snapshot> {
    const session = await post<Snapshot & { writer: string }>('start')
    writer = session.writer
    setClock(session.now)
    setShop(session.shop)
    setProjects(session.projects)
    return { state: session.state, occupied: session.occupied, entry: session.entry }
  }
  async function read() {
    const snapshot = await post<Snapshot>('state')
    setClock(snapshot.now)
    setShop(snapshot.shop)
    setProjects(snapshot.projects)
    return snapshot
  }
  return {
    online: true,
    connect() {
      const url = new URL('/api/room', location.href)
      url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
      return new WebSocket(url, ['pulang', writer])
    },
    start() {
      return (first ??= login())
    },
    read,
    pair: () => post<{ code: string; seconds: number }>('pair'),
    link: (code: string) => post('link', { code }),
    unlink: () => post('unlink'),
    redeem: (code: string) => post('invite', { code }),
    async act(command: Command, version: number) {
      const body = { ...command, id: crypto.randomUUID(), version }
      const next = await post<State>('action', body).catch((e) => {
        if (e instanceof Refused) throw e
        return post<State>('action', body)
      })
      // The action is already saved. A failed refresh only leaves older shared numbers on screen.
      if (isTrade(command.action) || isBuild(command.action)) await read().catch(() => undefined)
      return next
    },
  }
}

export const api = connection()
