import { setPeers } from './home/friends.ts'
import { setTally } from './home/community.ts'
import { setMemories } from './home/memories.ts'
import { isTable } from './home/table.ts'
import { now, setClock } from './home/clock.ts'
import { allProjects, complete, isBuild, setProjects } from './home/terrace.ts'
import { isTrade, setShop } from './home/warung.ts'
import type { Command, Snapshot, State } from './home/state.ts'
export class Refused extends Error {
  name = 'Refused'
}
// While a site is open, neighbours can change it. Nothing is asked when nothing is being built.
function follow(read: () => Promise<unknown>) {
  let synced = 0
  return () => {
    const at = now()
    if (at - synced < 15 || !allProjects().some((p) => !complete(p, at))) return
    synced = at
    void read().catch(() => undefined)
  }
}
function updateVillage(snapshot: Snapshot) {
  setClock(snapshot.now)
  setShop(snapshot.shop)
  setMemories(snapshot.memories)
  setTally(snapshot.tally)
  setPeers(snapshot.peers)
  setProjects(snapshot.projects)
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
    updateVillage(session)
    return { state: session.state, occupied: session.occupied, entry: session.entry }
  }
  async function read(renew = false) {
    const snapshot = await post<Snapshot>(renew ? 'state?offer=new' : 'state')
    updateVillage(snapshot)
    return snapshot
  }
  return {
    online: true,
    sync: follow(read),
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
      if (['friend', 'invites'].includes(command.action)) return (await read()).state
      if (isTable(command.action) || isTrade(command.action) || isBuild(command.action)) await read().catch(() => undefined)
      return next
    },
  }
}

export const api = connection()
