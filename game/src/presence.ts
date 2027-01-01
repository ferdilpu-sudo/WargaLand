import type { Frame, Welcome, Exterior } from './home/street.ts'

type Surface = { live: (homes: Exterior[]) => void; accept: (f: Frame, self: number) => void }
export function presence(
  canvas: HTMLCanvasElement,
  view: Surface,
  keys: Set<string>,
  connect: () => WebSocket,
) {
  let active = false,
    retry = 0,
    interval = 0,
    held = 0
  let socket: WebSocket | undefined
  function open() {
    const ws = connect()
    socket = ws
    let seq = 0
    ws.onopen = () => {
      if (socket !== ws) return
      interval = window.setInterval(() => {
        const d = Number(keys.has('d')) - Number(keys.has('a')) || held
        if (ws.readyState === 1 && ws.bufferedAmount < 1024) ws.send(++seq + ',' + d)
      }, 400)
    }
    ws.onmessage = receiver(canvas, view, () => socket === ws)
    ws.onclose = (e) => {
      if (socket !== ws) return
      clearInterval(interval)
      delete canvas.dataset.online
      view.accept({ seq: 0, players: [] }, 0)
      if (e.code === 4001) {
        label('Sesi lain aktif')
        return
      }
      label('Menghubungkan ulang…')
      if (active) retry = window.setTimeout(open, 1800)
    }
  }
  function stop() {
    active = false
    held = 0
    clearTimeout(retry)
    clearInterval(interval)
    socket?.close()
    socket = undefined
    delete canvas.dataset.online
    delete canvas.dataset.seq
  }
  function start() {
    stop()
    active = true
    view.live([])
    open()
  }
  return {
    start,
    stop,
    steer: (direction: number) => {
      held = direction
    },
  }
}

function label(text: string) {
  const el = document.querySelector('#population')
  if (el && el.textContent !== text) el.textContent = text
}
function receiver(canvas: HTMLCanvasElement, view: Surface, valid: () => boolean) {
  let self = 0,
    last = 0
  return (e: MessageEvent) => {
    if (!valid()) return
    const msg = JSON.parse(e.data) as Frame | Welcome
    if ('homes' in msg) {
      self = msg.self ?? self
      view.live(msg.homes)
    } else if (msg.seq > last && self) {
      last = msg.seq
      view.accept(msg, self)
      canvas.dataset.online = String(msg.players.length)
      canvas.dataset.seq = String(last)
      label(msg.players.length + ' aktif · ' + canvas.dataset.houses + ' rumah')
    }
  }
}
