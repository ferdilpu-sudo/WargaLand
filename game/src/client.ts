import type { Command, Snapshot, State } from './home/state.ts'
export class Refused extends Error {}
export function connection() {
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
  const read = () => post<Snapshot>('state')
  return {
    online: true,
    connect() {
      const url = new URL('/api/room', location.href)
      url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
      return new WebSocket(url, ['pulang', writer])
    },
    async start() {
      writer = (await post<{ writer: string }>('start')).writer
      return read()
    },
    read,
    async act(command: Command, version: number) {
      const body = { ...command, id: crypto.randomUUID(), version }
      try {
        return await post<State>('action', body)
      } catch (e) {
        if (e instanceof Refused) throw e
        return post<State>('action', body)
      }
    },
  }
}
