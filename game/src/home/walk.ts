import { type Plan, spot } from './plan.ts'
import { onStreet } from './village.ts'
export type Point = { x: number; z: number }
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export function local(p: Plan, point: Point) {
  const c = spot(p, 0, 0),
    x = point.x - c.x,
    z = point.z - c.z,
    a = (p.turn * Math.PI) / 2
  return {
    x: Math.round((x * Math.cos(a) - z * Math.sin(a)) * 100) / 100,
    z: Math.round((z * Math.cos(a) + x * Math.sin(a)) * 100) / 100,
  }
}
export function walkable(p: Plan, q: Point, inside: boolean) {
  if (onStreet(q.x, q.z)) return true
  if (Math.abs(q.x) > 5.55 || q.z < -7.6 || q.z > 8.6) return false
  if (q.z > 7.65 && Math.abs(q.x) > 1.65) return false
  const { x, z } = local(p, q)
  if (Math.abs(x) > 2.14 || Math.abs(z) > 2.65) return true
  if (!inside) return false
  if (z > 2.24) return Math.abs(x - (p.door - 1.5)) <= 0.29
  return Math.abs(x) < 1.7 && z > -2.19 && (z > 0 || Math.abs(x) < 0.52)
}
// Standing anywhere beyond the walls, including on the road.
export function outdoors(p: Plan, q: Point) {
  const { x, z } = local(p, q)
  return Math.abs(x) > 2.3 || Math.abs(z) > 2.8
}
const steps = [
  [0.5, 0],
  [-0.5, 0],
  [0, 0.5],
  [0, -0.5],
]
type Node = { q: Point; previous?: Node }
function trace(node: Node, start: Point) {
  const points: Point[] = []
  for (let n: Node | undefined = node; n; n = n.previous) {
    if (distance(n.q, start) > 0.001) points.push(n.q)
  }
  return points.reverse()
}

// A WASD stop or a turn can leave the player between grid points.
function anchors(p: Plan, start: Point, inside: boolean) {
  const candidates: Point[] = []
  for (const x of new Set([Math.floor(start.x * 2) / 2, Math.ceil(start.x * 2) / 2])) {
    for (const z of new Set([Math.floor(start.z * 2) / 2, Math.ceil(start.z * 2) / 2])) {
      const q = { x, z }
      if (walkable(p, q, inside) && walkable(p, { x: (x + start.x) / 2, z: (z + start.z) / 2 }, inside))
        candidates.push(q)
    }
  }
  return candidates.sort((a, b) => distance(a, start) - distance(b, start))
}
function direct(p: Plan, a: Point, b: Point, inside: boolean) {
  const count = Math.ceil(distance(a, b) / 0.5)
  const points: Point[] = []
  // Check at least every five centimetres, but display only one marker per half metre.
  for (let i = 1; i <= count * 10; i++) {
    const t = i / (count * 10)
    const point = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
    if (!walkable(p, point, inside)) return
    if (i % 10 === 0) points.push(point)
  }
  return points
}
export function route(p: Plan, start: Point, goal: Point, inside: boolean) {
  if (!walkable(p, goal, inside) || distance(start, goal) < 0.1) return []
  const straight = direct(p, start, goal, inside)
  if (straight) return straight
  const first = anchors(p, start, inside)[0]
  if (!first) return []
  const queue: Node[] = [{ q: first }]
  const seen = new Set([first.x + ',' + first.z])
  for (const node of queue) {
    const { q } = node
    if (distance(q, goal) < 0.36) {
      const path = trace(node, start)
      if (distance(q, goal) > 0.1 && direct(p, q, goal, inside)) path.push(goal)
      return path
    }
    for (const [dx, dz] of steps) {
      const next = { x: q.x + dx, z: q.z + dz },
        id = next.x + ',' + next.z
      if (seen.has(id) || !walkable(p, next, inside)) continue
      seen.add(id)
      queue.push({ q: next, previous: node })
    }
  }
  return []
}
