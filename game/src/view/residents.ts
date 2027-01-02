import * as T from 'three'
import { actor, character } from './actor.ts'
import { dispose } from './kit.ts'
import { neighbours } from './neighbours.ts'
import { outdoors } from '../home/walk.ts'
import type { State, Adult } from '../home/state.ts'

// One controllable adult. The child stays on the public street, outside the lot.
export function residents(canvas: HTMLCanvasElement, notify: (message: string) => void, left: () => void) {
  const group = new T.Group()
  let player: Awaited<ReturnType<typeof actor>> | undefined
  let requested: Adult | undefined,
    closed = false,
    generation = 0
  let current: State,
    inside = false
  const street = streetChild(group, canvas, notify, () => closed)
  const others = neighbours(group, canvas, () => closed)
  const stale = (id: number) => closed || id !== generation
  async function sync(s: State, interior: boolean, reset: boolean) {
    current = s
    street.retryOnChange()
    // Someone who walked out of the door keeps their position.
    const walked = inside && !interior && player && outdoors(s.plan, player.model.position)
    inside = interior
    if (reset && !walked) player?.place(s.plan, inside)
    const kind = s.avatar ?? 'female'
    if (requested === kind) return
    requested = kind
    const ticket = ++generation
    canvas.dataset.avatar = 'loading'
    try {
      const next = await actor(kind)
      if (stale(ticket)) return dispose(next.model)
      if (player) dispose(player.model)
      player = next
      group.add(player.model)
      player.place(current.plan, inside)
      canvas.dataset.adult = kind
      canvas.dataset.avatar = 'ready'
    } catch {
      if (stale(ticket)) return
      requested = undefined
      canvas.dataset.avatar = 'error'
      notify('Avatar belum termuat. Muat ulang untuk mencoba lagi.')
    }
  }
  function update(dt: number, keys: Set<string>, high: boolean) {
    if (!current) return false
    player?.detail(high)
    player?.labour(!!current.job)
    const motion = player?.update(dt, current.plan, inside, keys) ? 'walk' : 'idle'
    if (canvas.dataset.motion !== motion) canvas.dataset.motion = motion
    if (!player) return motion === 'walk'
    street.update(dt, inside, high)
    others.update(dt, !inside && current.stage === 'home', player.model.position)
    if (inside && current.spawn && outdoors(current.plan, player.model.position)) left()
    return motion === 'walk'
  }
  return {
    group,
    sync,
    update,
    player: () => player,
    inside: () => inside,
    close: () => void (closed = true),
  }
}

function streetChild(
  group: T.Group,
  canvas: HTMLCanvasElement,
  notify: (message: string) => void,
  closed: () => boolean,
) {
  let child: Awaited<ReturnType<typeof character>> | undefined,
    loadingChild = false,
    attempted = false,
    time = 0
  async function childOnStreet() {
    if (loadingChild || child || closed()) return
    loadingChild = true
    try {
      const npc = await character('kids')
      if (closed()) return dispose(npc.model)
      child = npc
      group.add(child.model)
      canvas.dataset.kids = 'ready'
    } catch {
      notify('Karakter anak belum termuat.')
    } finally {
      loadingChild = false
    }
  }
  function update(dt: number, inside: boolean, high: boolean) {
    if (!child) {
      if (!inside && !attempted) {
        attempted = true
        // Allow the first adult frame to reach the browser before fetching the street NPC.
        requestAnimationFrame(() => {
          if (!closed()) void childOnStreet()
        })
      }
      return
    }
    child.detail(high)
    child.model.visible = !inside
    if (inside) return
    const reduced = document.documentElement.hasAttribute('data-reduce-motion')
    if (!reduced) time = (time + dt) % 20
    const t = time % 10,
      dir = time < 10 ? 1 : -1
    child.model.position.set(dir * (Math.min(8, t) - 4), 0, 10)
    child.model.rotation.y = dir * (Math.PI / 2 + Math.PI * Math.max(0, t - 9))
    child.animate(dt, !reduced && t < 8)
  }
  return {
    update,
    retryOnChange() {
      if (!child && !loadingChild) attempted = false
    },
  }
}
