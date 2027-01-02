import { spot, type Plan } from './plan.ts'
import { garden, terrace, type Area } from './yard.ts'
import { whereabouts } from './harjo.ts'
import { sites } from './village.ts'
import type { State } from './state.ts'
import { distance, walkable, type Point } from './walk.ts'

export type Fixture = 'bed' | 'chest' | 'basket' | 'enter' | 'exit' | 'garden' | 'terrace' | Spot
// Places outside the plot.
type Spot = 'warung' | 'harjo' | 'balai' | 'well' | 'help'
// A size makes the whole building selectable, not just its centre.
export type Target = { id: Fixture; center: Point; samples?: Point[]; height: number; stand: Point; size?: [number, number, number] }
export const furniture = {
  bed: { x: -1.23, z: -1.22 },
  chest: { x: 1.23, z: -1.7 },
  basket: { x: 1.23, z: -0.49 },
}

export function nextFixture(s: State) {
  if (s.stage === 'bed') return 'bed'
  if (s.stage === 'basket') return 'basket'
  if (s.stage === 'choice') return 'chest'
}

// Stand beside an area of the yard, never on it.
function beside(p: Plan, { x, z, w, d }: Area) {
  const center = { x: x + w / 2 - 6, z: z + d / 2 - 8 }
  const sides = [
    { x: center.x, z: center.z + d / 2 + 0.5 },
    { x: center.x, z: center.z - d / 2 - 0.5 },
    { x: center.x + w / 2 + 0.5, z: center.z },
    { x: center.x - w / 2 - 0.5, z: center.z },
  ]
  return { center, stand: sides.find((q) => walkable(p, q, false))! }
}
// Samples follow the order in which the beds are drawn.
export function gardenTarget(p: Plan): Target {
  const area = garden(p)
  const { x, z, d } = area
  const samples = Array.from({ length: 6 }, (_, i) => ({ x: x + Math.floor(i / d) - 5.5, z: z + (i % d) - 7.5 }))
  return { id: 'garden', ...beside(p, area), samples, height: 0.4 }
}

// Where Pak Harjo stands at each time of day.
const posts: Record<string, number> = {
  bengkel: sites.bengkel,
  'proyek balai': sites.balai,
  'teras rumahnya': sites.home,
  'pos ronda': sites.ronda,
}
export const harjoSpot = (at?: number): Point => ({ x: posts[whereabouts(at).place] + 1.2, z: 7.2 })

function streetTargets(): Target[] {
  const building = (id: Fixture, x: number, height: number): Target => ({
    id,
    center: { x, z: 4.8 },
    height,
    stand: { x, z: 8 },
    size: [6.4, height, 5],
  })
  const small = (id: Fixture, x: number, height: number): Target => ({
    id,
    center: { x, z: 6.9 },
    height,
    stand: { x, z: 8 },
    size: [1.8, height, 1.4],
  })
  const him = harjoSpot()
  return [
    { id: 'harjo', center: him, height: 1.9, stand: { x: him.x - 0.9, z: 7.9 }, size: [1, 1.9, 1] },
    building('warung', sites.warung, 4),
    building('balai', sites.balai, 4),
    small('well', sites.well, 2.2),
    small('help', sites.board, 2),
  ]
}

export function targets(s: State, inside: boolean): Target[] {
  if (!s.spawn && s.stage !== 'bed') return []
  const p = s.plan
  const door = p.door - 1.5
  const at = (x: number, z: number) => spot(p, x, z)
  const entry = at(door, 2.5)
  if (!inside)
    return [
      { id: 'enter', center: entry, height: 1.15, stand: at(door, 3) },
      ...(s.garden || s.goal === 'kebun' ? [gardenTarget(p)] : []),
      ...(s.terrace || s.goal === 'teras' ? [{ id: 'terrace' as const, ...beside(p, terrace(p)), height: 0.2 }] : []),
      ...(s.stage === 'home' ? streetTargets() : []),
    ]
  const items: Target[] = [{ id: 'exit', center: entry, height: 0.25, stand: at(door, 2) }]
  for (const id of ['bed', 'chest', 'basket'] as const) {
    if (id === 'basket' && s.stage !== 'basket') continue
    const { x, z } = furniture[id]
    items.push({
      id,
      center: at(x, z),
      samples: id === 'bed' ? [at(x, z - 0.7), at(x, z + 0.7)] : [],
      height: id === 'bed' ? 0.82 : id === 'chest' ? 0.8 : 0.59,
      stand: at(Math.sign(x) * 0.5, Math.round(z * 2) / 2),
    })
  }
  return items
}
export function nearest(items: Target[], player: Point) {
  return items.slice().sort((a, b) => distance(a.stand, player) - distance(b.stand, player))[0]
}
