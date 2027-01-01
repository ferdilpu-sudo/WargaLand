import { type Plan, spot } from './plan.ts'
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
  if (Math.abs(q.x) > 5.55 || q.z < -7.6 || q.z > 8.6) return false
  if (q.z > 7.65 && Math.abs(q.x) > 1.65) return false
  const { x, z } = local(p, q)
  if (Math.abs(x) > 2.14 || Math.abs(z) > 2.65) return true
  if (!inside) return false
  if (z > 2.24) return Math.abs(x - (p.door - 1.5)) <= 0.29
  return Math.abs(x) < 1.7 && z > -2.19 && (z > 0 || Math.abs(x) < 0.52)
}
export function route(p: Plan, start: Point, goal: Point, inside: boolean) {
  const queue = [{ q: start, path: [] as Point[] }],
    seen = new Set<string>()
  for (const { q, path } of queue) {
    if (distance(q, goal) < 0.36) return path
    for (const [dx, dz] of [
      [0.5, 0],
      [-0.5, 0],
      [0, 0.5],
      [0, -0.5],
    ]) {
      const next = { x: q.x + dx, z: q.z + dz },
        id = next.x + ',' + next.z
      if (seen.has(id) || !walkable(p, next, inside)) continue
      seen.add(id)
      queue.push({ q: next, path: [...path, next] })
    }
  }
  return []
}
