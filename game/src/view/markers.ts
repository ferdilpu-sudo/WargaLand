import * as T from 'three'
import type { Mark } from '../home/guide.ts'
import type { Target } from '../home/objects.ts'

// Labels are real buttons above each place, so touch, mouse, keyboard and screen readers share them.
export function markers(camera: T.Camera) {
  const root = document.querySelector<HTMLElement>('#markers')!
  const aside = document.querySelector('aside')!
  let items: { el: HTMLButtonElement; at: T.Vector3; hot: boolean }[] = []
  let shown = ''
  const v = new T.Vector3()
  function show(list: Mark[], targets: Target[]) {
    const placed = list.flatMap((mark) => {
      const target = targets.find((t) => t.id === mark.id)
      return target ? [{ ...mark, target }] : []
    })
    const key = JSON.stringify(placed.map(({ id, label, hot, target }) => [id, label, hot, target.center]))
    if (key === shown) return
    shown = key
    const focused = (document.activeElement as HTMLElement | null)?.dataset.key
    items = placed.map(({ id, label, hot, target }) => {
      const el = document.createElement('button')
      el.dataset.key = 'go-' + id
      el.classList.toggle('hot', hot)
      el.appendChild(document.createElement('span')).textContent = label
      return { el, hot, at: new T.Vector3(target.center.x, target.id === 'enter' ? 4.4 : target.height + 0.5, target.center.z) }
    })
    root.replaceChildren(...items.map((i) => i.el))
    items.find((i) => i.el.dataset.key === focused)?.el.focus()
    update()
  }
  function project(at: T.Vector3) {
    v.copy(at).project(camera)
    return { x: ((v.x + 1) * innerWidth) / 2, y: ((1 - v.y) * innerHeight) / 2 }
  }
  // The suggested place stays at the edge of the view when it is out of sight.
  function update() {
    if (!items.length) return
    const tools = aside.getBoundingClientRect()
    const wide = innerWidth > 720 || innerHeight < 530
    const left = wide ? Math.min(innerWidth * 0.42, 420) : 10
    const bottom = innerHeight * (wide ? 0.8 : 0.5)
    for (const { el, at, hot } of items) {
      let { x, y } = project(at)
      if (hot) {
        const half = el.offsetWidth / 2
        x = Math.min(innerWidth - 116 - half, Math.max(left + half, x))
        y = Math.min(bottom, Math.max(130, y))
      }
      // Names give way to the camera buttons on the right.
      const edge = y > tools.top - 10 && y < tools.bottom + 50 ? tools.left - 50 : innerWidth - 40
      const visible = x > 50 && x < edge && y > 90 && y < innerHeight
      if (el.hidden === visible) el.hidden = !visible
      if (visible) el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`
    }
  }
  // Phones move a tap to the nearest button, which would steal taps meant for a plant.
  // So the scene receives every pointer and asks here whether it hit a label exactly.
  const hit = (x: number, y: number) =>
    items.find(({ el }) => {
      if (el.hidden) return false
      const r = el.firstElementChild!.getBoundingClientRect()
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
    })?.el.dataset.key
  return { show, update, hit, project }
}

// Floating text above the player after work or a sale.
export function pop(text: string, { x, y }: { x: number; y: number }) {
  if (!text) return
  const el = document.createElement('output')
  el.textContent = text
  el.className = 'gain'
  el.style.left = x + 'px'
  el.style.top = y + 'px'
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 1600)
}
