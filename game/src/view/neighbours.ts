import * as T from 'three'
import { harjoSpot } from '../home/objects.ts'
import { distance, type Point } from '../home/walk.ts'
import { sites } from '../home/village.ts'
import { character } from './actor.ts'
import { dispose } from './kit.ts'

type Person = Awaited<ReturnType<typeof character>> & { home: () => Point }

// Bu Sari, Pak Harjo and a hall volunteer. They load after the player can already move.
export function neighbours(group: T.Group, canvas: HTMLCanvasElement, closed: () => boolean) {
  const people: Person[] = []
  let started = false
  async function load() {
    started = true
    const cast = [
      ['female', 0xd8485a, () => ({ x: sites.warung + 0.9, z: 7.2 })],
      ['male', 0xe07a2c, () => harjoSpot()],
      ['female', 0x3d9a6a, () => ({ x: sites.balai - 1.4, z: 7.1 })],
    ] as const
    try {
      for (const [kind, shirt, home] of cast) {
        const person = { ...(await character(kind, shirt)), home }
        if (closed()) return dispose(person.model)
        const { x, z } = home()
        person.model.position.set(x, 0.06, z)
        person.detail(false)
        people.push(person)
        group.add(person.model)
      }
      canvas.dataset.neighbours = 'ready'
    } catch {
      // The places keep working without their people. Try again on the next visit outside.
      started = false
      for (const p of people.splice(0)) dispose(p.model)
    }
  }
  function step({ model, animate, home }: Person, dt: number, player: Point) {
    const goal = home()
    const pos = model.position
    const far = Math.abs(goal.x - pos.x) > 0.1
    // Follow the road to the next place, then step back to the front of it.
    const to = far ? { x: goal.x, z: 9.2 } : goal
    const next = far && Math.abs(pos.z - 9.2) > 0.1 ? { x: pos.x, z: 9.2 } : to
    const left = distance(pos, next)
    const moving = left > 0.05
    if (moving) {
      const f = Math.min(1, (1.3 * dt) / left)
      model.rotation.y = Math.atan2(next.x - pos.x, next.z - pos.z)
      pos.x += (next.x - pos.x) * f
      pos.z += (next.z - pos.z) * f
    } else {
      const near = distance(pos, player) < 2.6
      model.rotation.y = near ? Math.atan2(player.x - pos.x, player.z - pos.z) : 0
    }
    model.visible = Math.abs(pos.x - player.x) < 18
    if (model.visible) animate(dt, moving)
  }
  function update(dt: number, show: boolean, player: Point) {
    if (show && !started) void load()
    for (const person of people) {
      if (show) step(person, dt, player)
      else person.model.visible = false
    }
  }
  return { update }
}
