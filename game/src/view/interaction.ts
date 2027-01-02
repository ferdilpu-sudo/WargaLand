import * as T from 'three'
import { nearest, targets, type Target, type Fixture } from '../home/objects.ts'
import { distance, type Point } from '../home/walk.ts'
import type { State } from '../home/state.ts'
import type { actor } from './actor.ts'

type Walker = Awaited<ReturnType<typeof actor>>

type Pick = { item: Target; sample?: number }

// Compare projected centers at actual furniture height, including after camera rotation.
function pick(items: Target[], q: Point, camera: T.Camera): Pick | undefined {
  const project = (point: Point, y: number) => new T.Vector3(point.x, y, point.z).project(camera)
  const pointer = project(q, 0)
  let best: Pick | undefined
  let limit = 1
  for (const item of items) {
    const points = item.samples?.length ? item.samples : [item.center]
    for (const [sample, point] of (item.id === 'bed' ? [item.center, ...points] : points).entries()) {
      const center = project(point, item.height)
      const dx = (Math.abs(pointer.x - center.x) * innerWidth) / 2
      const dy = (Math.abs(pointer.y - center.y) * innerHeight) / 2
      const score = Math.max(dx, dy) / 22
      if (score <= limit) {
        best = { item, sample: item.samples ? sample : undefined }
        limit = score
      }
    }
  }
  return best ?? pickBuilding(items, q, camera)
}
// The tap is a point on the ground. Follow the same line of sight back up to the walls.
function pickBuilding(items: Target[], q: Point, camera: T.Camera) {
  const sight = camera.getWorldDirection(new T.Vector3())
  const ray = new T.Ray(new T.Vector3(q.x, 0, q.z).addScaledVector(sight, -80), sight)
  const hit = new T.Vector3()
  let best: Pick | undefined
  let nearestHit = Infinity
  for (const item of items) {
    if (!item.size) continue
    const [w, h, d] = item.size
    const { x, z } = item.center
    const box = new T.Box3(new T.Vector3(x - w / 2, 0, z - d / 2), new T.Vector3(x + w / 2, h, z + d / 2))
    const length = ray.intersectBox(box, hit)?.distanceTo(ray.origin) ?? Infinity
    if (length < nearestHit) {
      best = { item }
      nearestHit = length
    }
  }
  return best
}

export function interact(
  player: Walker | undefined,
  s: State,
  inside: boolean,
  camera: T.Camera,
  ready: (id: Fixture, sample?: number) => void,
  notify: (message: string) => void,
  q?: Point | Fixture,
) {
  if (!player) return notify('Tunggu sampai karakter siap.')
  // From the room, any place outside can be a destination too.
  const items = [...targets(s, inside), ...(typeof q === 'string' && inside ? targets(s, false) : [])]
  const pos = player.model.position
  const found = q && typeof q !== 'string' ? pick(items, q, camera) : undefined
  const item = typeof q === 'string' ? items.find((t) => t.id === q) : q ? found?.item : nearest(items, pos)
  if (!item) {
    if (!q || typeof q === 'string') return notify('Belum ada objek yang dapat digunakan.')
    if (!player.move(s.plan, q, inside)) notify('Jalan ke sana terhalang.')
    return
  }
  const arrive = () => {
    if (distance(pos, item.stand) > 0.4) return
    player.model.rotation.y = Math.atan2(item.center.x - pos.x, item.center.z - pos.z)
    ready(item.id, found?.sample)
  }
  const path = player.plan(s.plan, item.stand, inside)
  if (distance(pos, item.stand) < 0.15) return arrive()
  if (!path.length) return notify('Jalur terhalang. Coba dari sisi lain.')
  player.follow(path, arrive)
}
