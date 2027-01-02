import * as T from 'three'
import { nearest, targets, type Target, type Fixture } from '../home/objects.ts'
import { distance, type Point } from '../home/walk.ts'
import type { State } from '../home/state.ts'
import type { actor } from './actor.ts'

type Walker = Awaited<ReturnType<typeof actor>>

// Compare projected centers at actual furniture height, including after camera rotation.
function pick(items: Target[], q: Point, camera: T.Camera) {
  const project = (point: Point, y: number) => new T.Vector3(point.x, y, point.z).project(camera)
  const pointer = project(q, 0)
  let best: Target | undefined
  let limit = 1
  for (const item of items) {
    for (const sample of [item.center, ...(item.samples ?? [])]) {
      const center = project(sample, item.height)
      const dx = (Math.abs(pointer.x - center.x) * innerWidth) / 2
      const dy = (Math.abs(pointer.y - center.y) * innerHeight) / 2
      const score = Math.max(dx, dy) / 22
      if (score <= limit) {
        best = item
        limit = score
      }
    }
  }
  return best
}

export function interact(
  player: Walker | undefined,
  s: State,
  inside: boolean,
  camera: T.Camera,
  ready: (id: Fixture) => void,
  notify: (message: string) => void,
  q?: Point | Fixture,
) {
  if (!player) return notify('Tunggu sampai karakter siap.')
  const items = targets(s, inside)
  const pos = player.model.position
  const item = typeof q === 'string' ? items.find((t) => t.id === q) : q ? pick(items, q, camera) : nearest(items, pos)
  if (!item) {
    if (!q || typeof q === 'string') return notify('Belum ada objek yang dapat digunakan.')
    if (!player.move(s.plan, q, inside)) notify('Pilih jalan kosong di dalam pagar.')
    return
  }
  const arrive = () => {
    if (distance(pos, item.stand) > 0.4) return
    player.model.rotation.y = Math.atan2(item.center.x - pos.x, item.center.z - pos.z)
    ready(item.id)
  }
  const path = player.plan(s.plan, item.stand, inside)
  if (distance(pos, item.stand) < 0.15) return arrive()
  if (!path.length) return notify('Jalur terhalang. Coba dari sisi lain.')
  player.follow(path, arrive)
}
