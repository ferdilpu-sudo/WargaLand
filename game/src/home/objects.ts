import { spot } from './plan.ts'
import type { State } from './state.ts'
import { distance, type Point } from './walk.ts'

export type Fixture = 'bed' | 'chest' | 'basket' | 'enter' | 'exit' | 'gate'
export type Target = { id: Fixture; center: Point; samples?: Point[]; height: number; stand: Point }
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

export function targets(s: State, inside: boolean): Target[] {
  if (!s.spawn && s.stage !== 'bed') return []
  const p = s.plan
  const door = p.door - 1.5
  const at = (x: number, z: number) => spot(p, x, z)
  const entry = at(door, 2.5)
  if (!inside)
    return [
      { id: 'enter', center: entry, height: 1.15, stand: at(door, 3) },
      { id: 'gate', center: { x: 0, z: 8.2 }, height: 0.15, stand: { x: 0, z: 8 } },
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
