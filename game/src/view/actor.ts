import { characterDetail } from './detail.ts'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { hairstyle } from './hair.ts'
import { type Plan, spot } from '../home/plan.ts'
import { local, route, distance, outdoors, type Point, walkable } from '../home/walk.ts'
import type { Adult } from '../home/state.ts'
import { consumeModel } from './models.ts'
import { bowing, dye } from './dye.ts'
export async function character(kind: Adult | 'kids', shirt?: number) {
  const { scene: model, animations } = await new GLTFLoader().parseAsync(await consumeModel(kind), '')
  if (kind === 'female') hairstyle(model)
  model.traverse((o) => {
    if (o instanceof T.Mesh) {
      if (o.material instanceof T.MeshStandardMaterial) {
        const old = o.material
        o.material = new T.MeshLambertMaterial({ map: old.map, color: old.color, side: old.side })
        old.dispose()
        if (shirt && o.material.map) dye(o.material, shirt)
      }
      o.castShadow = false
      o.frustumCulled = false
    }
  })
  const mixer = new T.AnimationMixer(model)
  const clip = (name: string) => mixer.clipAction(T.AnimationClip.findByName(animations, name)!)
  const idle = clip('Idle'),
    walk = clip('Walk')
  let active = idle.play()
  function animate(dt: number, moving: boolean) {
    const next = moving ? walk : idle
    if (next !== active) {
      active.fadeOut(0.16)
      active = next.reset().fadeIn(0.16).play()
    }
    mixer.update(dt)
  }
  return { model, animate, detail: characterDetail(model) }
}
export async function actor(kind: Adult) {
  const { model, animate, detail } = await character(kind)
  let path: Point[] = []
  let arrived: (() => void) | undefined
  const pos = model.position
  const { update: bow, bend, labour } = bowing(model)
  function place(p: Plan, spawn: boolean, position?: Point) {
    follow([])
    const q = position ?? (spawn ? spot(p, 0, -1) : { x: 0, z: 8 })
    pos.set(q.x, spawn ? 0.21 : 0.135, q.z)
    model.rotation.y = spawn ? (p.turn * Math.PI) / 2 : 0.3
  }
  function plan(p: Plan, q: Point, inside: boolean) {
    follow([])
    return route(p, pos, q, inside)
  }
  function follow(points: Point[], done?: () => void) {
    arrived = done
    path = points
    return path.length > 0
  }
  const move = (p: Plan, q: Point, inside: boolean) => follow(plan(p, q, inside))
  function update(dt: number, p: Plan, inside: boolean, keys: Set<string>) {
    const dx = Number(keys.has('d')) - Number(keys.has('a')),
      dz = Number(keys.has('s')) - Number(keys.has('w'))
    if (dx || dz) follow([])
    const q = dx || dz ? { x: pos.x + dx, z: pos.z + dz } : path[0]
    const moving = q && advance(q, dt, p, inside)
    animate(dt * pace(p, inside) / 1.13, !!moving)
    bow(dt, !!moving)
    return !!moving
  }
  // Stroll indoors, walk faster in the yard and on the road.
  const pace = (p: Plan, inside: boolean) => (inside && !outdoors(p, pos) ? 1.4 : pos.z > 8.2 ? 3 : 2)
  function advance(q: Point, dt: number, p: Plan, inside: boolean) {
    const d = distance(pos, q),
      f = Math.min(1, (pace(p, inside) * dt) / Math.max(d, 0.0001))
    const x = pos.x + (q.x - pos.x) * f,
      z = pos.z + (q.z - pos.z) * f
    if (!walkable(p, { x, z }, inside)) {
      follow([])
      return false
    }
    if (d > 0.001) model.rotation.y = Math.atan2(q.x - pos.x, q.z - pos.z)
    const r = local(p, { x, z })
    const onFloor = Math.abs(r.x) < 2 && Math.abs(r.z) < 2.6
    const height = onFloor ? 0.21 : z > 7.61 ? 0.135 : 0.056
    pos.set(x, height, z)
    if (f === 1) {
      path.shift()
      if (!path.length && arrived) {
        const done = arrived
        arrived = undefined
        done()
      }
    }
    return true
  }
  return { model, plan, follow, move, place, update, detail, bend, labour }
}
