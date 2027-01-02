import type { Frame, Welcome, Exterior } from './home/street.ts'

type Surface = { live: (homes: Exterior[]) => void; accept: (f: Frame, self: number) => void }
export function presence(
  canvas: HTMLCanvasElement,
  view: Surface,
  keys: Set<string>,
  connect: () => WebSocket,
) {
  let held = 0
  const channel = transport(
    connect,
    () => {
      const apply = receiver(canvas, view)
      return { apply, direction: () => Number(keys.has('d')) - Number(keys.has('a')) || held }
    },
    () => {
      held = 0
      keys.clear()
      delete canvas.dataset.online
      delete canvas.dataset.seq
      view.accept({ seq: 0, players: [] }, 0)
    },
  )
  return {
    start() {
      view.live([])
      channel.start()
    },
    stop: channel.stop,
    steer(direction: number) {
      if (canvas.dataset.online) held = direction
    },
  }
}

// Never keep sending an old direction into a new session.
function transport(
  connect: () => WebSocket,
  session: () => { apply: (e: MessageEvent) => void; direction: () => number },
  clear: () => void,
) {
  let socket: WebSocket | undefined,
    interval = 0,
    retry = 0
  function disconnect() {
    clearTimeout(retry)
    clearInterval(interval)
    const old = socket
    socket = undefined
    old?.close()
    clear()
  }
  function offline() {
    disconnect()
    label('Koneksi terputus · menunggu jaringan')
  }
  function open() {
    disconnect()
    if (!navigator.onLine) return offline()
    label('Menghubungkan…')
    const ws = connect(),
      input = session()
    socket = ws
    let seq = 0,
      last = performance.now()
    interval = window.setInterval(() => {
      if (performance.now() - last > 6000) return reconnect()
      if (ws.readyState === 1 && ws.bufferedAmount < 1024) ws.send(++seq + ',' + input.direction())
    }, 400)
    ws.onmessage = (e) => {
      if (socket !== ws) return
      last = performance.now()
      input.apply(e)
    }
    ws.onclose = (e) => {
      if (socket !== ws) return
      if (e.code !== 4001) return reconnect()
      lifecycle.stop()
      label('Sesi lain aktif')
    }
  }
  function reconnect() {
    disconnect()
    label('Menghubungkan ulang…')
    retry = window.setTimeout(open, 1800)
  }
  const lifecycle = networkEvents(open, offline, disconnect)
  return lifecycle
}
function networkEvents(open: () => void, offline: () => void, disconnect: () => void) {
  function stop() {
    window.removeEventListener('offline', offline)
    window.removeEventListener('online', open)
    disconnect()
  }
  return {
    stop,
    start() {
      window.addEventListener('offline', offline)
      window.addEventListener('online', open)
      open()
    },
  }
}

function label(text: string) {
  const el = document.querySelector('#population')
  if (el && el.textContent !== text) el.textContent = text
}
function receiver(canvas: HTMLCanvasElement, view: Surface) {
  let self = 0,
    last = 0
  return (e: MessageEvent) => {
    const msg = JSON.parse(e.data) as Frame | Welcome
    if ('homes' in msg) {
      self = msg.self ?? self
      view.live(msg.homes)
      const stalls = document.querySelector('#street-stalls')
      if (stalls) stalls.textContent = msg.homes.filter(h => h.chips)
        .map(h => `Keripik · Kavling ${h.id} · ${h.chips === 'open' ? 'Buka' : 'Tutup'}`).join(' / ')
    } else if (msg.seq > last && self) {
      last = msg.seq
      view.accept(msg, self)
      canvas.dataset.online = String(msg.players.length)
      canvas.dataset.seq = String(last)
      label(msg.players.length + ' aktif · ' + canvas.dataset.houses + ' rumah')
    }
  }
}
