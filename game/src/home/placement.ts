import { local, type Point } from './walk.ts'
import type { State } from './state.ts'

// A tap matches a corner or the front edge of the rotated footprint.
// The stage buttons remain a keyboard-accessible way to snap automatically.
export function placement(s: State, q: Point) {
  const { x, z } = local(s.plan, q)
  if (s.stage === 'foundation') {
    return Math.hypot(Math.abs(x) - 2, Math.abs(z) - 2.5) < 0.8 ? 'mark' : null
  }
  if (s.stage === 'structure') {
    return Math.abs(x) < 2.1 && Math.abs(z - 2.5) < 0.8 ? 'panel' : null
  }
}
