import { bounds, spot, type Plan } from './plan.ts'
import type { Point } from './walk.ts'

// Plot cells, like Plan. Subtract 6 and 8 for world coordinates.
export type Area = { x: number; z: number; w: number; d: number }
export type Goal = 'teras' | 'kebun'

// Paving from the door, along one side of the house, to the bridge.
export function paving(p: Plan): Point[] {
  const door = spot(p, p.door - 1.5, 3.1)
  const { cx, w } = bounds(p)
  const side = p.turn === 2 ? cx - w / 2 - 0.5 : door.x
  return [door, { x: side, z: door.z }, { x: side, z: 7.38 }, { x: 0, z: 7.38 }]
}

export function overlaps(a: Area, b: Area) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.z < b.z + b.d && b.z < a.z + a.d
}

export function blocksPaving(p: Plan, area: Area) {
  const half = 0.37
  const points = paving(p)
  return points.slice(1).some((b, i) => {
    const a = points[i]
    return overlaps(area, {
      x: Math.min(a.x, b.x) + 6 - half,
      z: Math.min(a.z, b.z) + 8 - half,
      w: Math.abs(a.x - b.x) + 2 * half,
      d: Math.abs(a.z - b.z) + 2 * half,
    })
  })
}

const legal = ({ x, z, w, d }: Area) => x >= 1 && z >= 1 && x + w <= 11 && z + d <= 14
const footprint = (p: Plan): Area => ({ x: p.x, z: p.z, w: bounds(p).w, d: bounds(p).d })

// A rectangle given in house coordinates, so it follows the rotation.
function attached(p: Plan, x: number, z: number, w: number, d: number): Area {
  const center = spot(p, x, z)
  const [width, depth] = p.turn % 2 ? [d, w] : [w, d]
  const cell = (v: number) => Math.round(v * 2) / 2
  return { x: cell(center.x + 6 - width / 2), z: cell(center.z + 8 - depth / 2), w: width, d: depth }
}

export function terrace(p: Plan): Area & { front: boolean } {
  const front = attached(p, p.door - 1.5, 3.5, 3, 2)
  if (legal(front)) return { ...front, front: true }
  const walls = [1, 0, -1].flatMap((z) => [attached(p, 3, z, 2, 3), attached(p, -3, z, 2, 3)])
  const back = [0.5, -0.5].map((x) => attached(p, x, -3.5, 3, 2))
  const free = [...walls, ...back].find((a) => legal(a) && !blocksPaving(p, a))
  if (!free) throw Error('No terrace site')
  return { ...free, front: false }
}

// The garden leaves room for the terrace and the paving, so both can be built later.
export function garden(p: Plan): Area {
  const house = footprint(p)
  const aisle = { x: house.x - 1, z: house.z - 1, w: house.w + 2, d: house.d + 2 }
  const deck = terrace(p)
  let best: Area | undefined
  let lowest = Infinity
  for (const [w, d] of [
    [3, 2],
    [2, 3],
  ])
    for (let x = 1; x <= 11 - w; x++)
      for (let z = 1; z <= 14 - d; z++) {
        const area = { x, z, w, d }
        if (overlaps(area, house) || overlaps(area, deck) || blocksPaving(p, area)) continue
        const away = Math.hypot(x + w / 2 - house.x - house.w / 2, z + d / 2 - house.z - house.d / 2)
        const score = away + (overlaps(area, aisle) ? 20 : 0)
        if (score < lowest) {
          best = area
          lowest = score
        }
      }
  if (!best) throw Error('No garden site')
  return best
}

export const site = (p: Plan, goal: Goal): Area => (goal === 'teras' ? terrace(p) : garden(p))

// The last two rows are outside the buildable area. Keep the bridge approach free.
export const kioskX = (p: Plan) => paving(p)[2].x > 0 ? -4 : 4
