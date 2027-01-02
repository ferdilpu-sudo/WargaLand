import { tapGesture } from './tap.ts'
import type { Point } from '../home/walk.ts'

type Callbacks = {
  project: (event: PointerEvent) => Point | null
  preview: (point: Point) => boolean
  release: () => void
  hide: () => void
  select: (point: Point) => void
  // Returns true when the tap belonged to a label.
  label: (event: PointerEvent) => boolean
}
export function hold(canvas: HTMLCanvasElement, signal: AbortSignal, actions: Callbacks) {
  const tap = tapGesture()
  const options = { signal }
  let timer = 0,
    held = false
  function cancel() {
    clearTimeout(timer)
    tap.cancel()
    if (held) actions.hide()
    held = false
  }
  function begin(e: PointerEvent) {
    tap.begin(e)
    if (!tap.active()) return
    const q = actions.project(e)
    if (q)
      timer = window.setTimeout(() => {
        held = actions.preview(q)
      }, 380)
  }
  function end(e: PointerEvent) {
    const valid = tap.finish(e)
    const preview = held
    held = false
    clearTimeout(timer)
    if (!valid) return actions.hide()
    if (preview) return actions.release()
    if (actions.label(e)) return
    const q = actions.project(e)
    if (q) actions.select(q)
  }
  window.addEventListener('pointerdown', cancel, { signal, capture: true })
  canvas.addEventListener('pointerdown', begin, options)
  canvas.addEventListener(
    'pointermove',
    (e) => {
      tap.move(e)
      if (!tap.active()) cancel()
    },
    options,
  )
  canvas.addEventListener('pointerup', end, options)
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), options)
  for (const event of ['pointercancel', 'lostpointercapture']) canvas.addEventListener(event, cancel, options)
  for (const event of ['blur', 'resize', 'keydown', 'wheel', 'pagehide'])
    window.addEventListener(event, cancel, options)
  document.addEventListener('visibilitychange', cancel, options)
  signal.addEventListener('abort', cancel, { once: true })
}
