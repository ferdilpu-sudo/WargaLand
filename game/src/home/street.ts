import type { State } from './state.ts'
import type { Plan } from './plan.ts'

export type Exterior = {
  id: number
  plan: Plan
  paint: number
  ridge: number
  terrace?: boolean
  chips?: 'open' | 'closed'
}
export type Walker = [plot: number, x: number, direction: number, male: number]
export type Frame = { seq: number; players: Walker[] }
export type Welcome = { homes: Exterior[]; self: number }

export function exterior(s: State): Exterior | null {
  if (!s.plot || !s.spawn) return null
  const { x, z, turn, frame, door } = s.plan
  const chips = s.listing ? ('open' as const) : ('closed' as const)
  return {
    ...(s.homeStall && { chips }),
    id: s.plot,
    plan: { x, z, turn, frame, door },
    paint: s.paint,
    ridge: s.ridge,
    ...(s.terrace?.done && { terrace: true }),
  }
}

export function offset(id: number) {
  return { x: (((id - 1) % 10) - 4.5) * 14, z: (Math.floor((id - 1) / 10) - 1) * 24 }
}

// Each client sends only a sequence and a direction. The server owns distance and speed.
export function pedestrian(id: number, male: boolean, now: number) {
  let x = offset(id).x,
    direction = 0,
    sequence = 0,
    last = now,
    previous = now
  function input(message: unknown, t: number) {
    if (typeof message !== 'string' || message.length > 20 || !/^\d{1,9},(-1|0|1)$/.test(message))
      return false
    const [n, d] = message.split(',').map(Number)
    if (n <= sequence) return false
    if (sequence && t - last < 50) return true
    sequence = n
    direction = d
    last = t
    return true
  }
  function step(t: number): Walker {
    const dt = Math.max(0, Math.min(500, t - previous))
    previous = t
    if (t - last > 1500) direction = 0
    x = Math.max(-70, Math.min(70, x + direction * dt * 0.00135))
    return [id, Math.round(x * 100) / 100, direction, Number(male)]
  }
  return { input, step, expired: (t: number) => t - last > 8000 }
}
