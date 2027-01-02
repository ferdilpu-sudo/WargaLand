import { local, type Point } from './walk.ts'
import type { State } from './state.ts'

// Local coordinates rotate with the house. Start on the door side.
export const corners = [
  { x: -2, z: 2.5, name: 'kiri depan' },
  { x: 2, z: 2.5, name: 'kanan depan' },
  { x: 2, z: -2.5, name: 'kanan belakang' },
  { x: -2, z: -2.5, name: 'kiri belakang' },
]
export const sides = [
  { x: 0, z: 2.5, name: 'depan' },
  { x: 2, z: 0, name: 'kanan' },
  { x: 0, z: -2.5, name: 'belakang' },
  { x: -2, z: 0, name: 'kiri' },
]

export function placement(s: State, q: Point) {
  const { x, z } = local(s.plan, q)
  const index = s.placed ?? 0
  if (s.stage === 'foundation') {
    const corner = corners[index]
    return Math.hypot(x - corner.x, z - corner.z) < 0.8 ? 'mark' : null
  }
  if (s.stage === 'structure') {
    const side = sides[index]
    const hit = side.x
      ? Math.abs(x - side.x) < 0.8 && Math.abs(z) < 2.1
      : Math.abs(z - side.z) < 0.8 && Math.abs(x) < 1.6
    return hit ? 'panel' : null
  }
}
