export type Plan = { x: number; z: number; turn: number; door: number; frame: number }
export const initial: Plan = { x: 4, z: 4, turn: 0, door: 1, frame: 0 }
export const frames = [0x12685f, 0x925439, 0x315080]
export const paints = [0xffedbc, 0x97d7c2, 0xffb490]
export class Conflict extends Error {}
export function check(ok: unknown, msg = 'Pilihan tidak berlaku.'): asserts ok {
  if (!ok) throw new Conflict(msg)
}
export function integer(v: unknown, max: number, min = 0): number {
  check(typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max)
  return v
}
export function bounds(p: Plan) {
  const w = p.turn % 2 ? 5 : 4,
    d = 9 - w
  return { w, d, front: 16 - p.z - d, cx: p.x + w / 2 - 6, cz: p.z + d / 2 - 8 }
}
// Every rotation has a perimeter path to the street and a clear central aisle.
// Only the two middle door slots are editable. Furniture stays at the back corners.
const legal = { left: 1, right: 11, back: 1, front: 14 }

export function fit(p: Plan, preview = false): Plan {
  const { w, d } = bounds(p)
  const area = preview ? { left: 0, right: 12, back: 0, front: 16 } : legal
  return {
    ...p,
    x: Math.max(area.left, Math.min(p.x, area.right - w)),
    z: Math.max(area.back, Math.min(p.z, area.front - d)),
  }
}

export function issue(p: Plan) {
  const next = fit(p)
  const errors = []
  if (next.x !== p.x) errors.push('Sisakan satu petak di ' + (p.x < next.x ? 'kiri.' : 'kanan.'))
  if (next.z !== p.z)
    errors.push(p.z < next.z ? 'Sisakan satu petak di belakang.' : 'Sisakan dua petak di depan.')
  return errors.join(' ')
}

export function conflicts(p: Plan) {
  const { w, d } = bounds(p)
  const cells = []
  for (let x = p.x; x < p.x + w; x++)
    for (let z = p.z; z < p.z + d; z++) {
      if (x < legal.left || x >= legal.right || z < legal.back || z >= legal.front) cells.push({ x, z })
    }
  return cells
}
export function validate(value: unknown): Plan {
  check(value && typeof value === 'object')
  const p = value as Plan
  const plan = {
    x: integer(p.x, 11),
    z: integer(p.z, 15),
    turn: integer(p.turn, 3),
    door: integer(p.door, 2, 1),
    frame: integer(p.frame, 2),
  }
  check(!issue(plan), issue(plan))
  return plan
}
export function spot(p: Plan, x: number, z: number) {
  const { cx, cz } = bounds(p),
    a = (p.turn * Math.PI) / 2
  return { x: cx + x * Math.cos(a) + z * Math.sin(a), z: cz + z * Math.cos(a) - x * Math.sin(a) }
}
