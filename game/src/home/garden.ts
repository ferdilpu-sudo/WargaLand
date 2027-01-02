import { check, integer } from './plan.ts'
import type { Bed, State } from './state.ts'

// Real seconds from planting to harvest. One watering at any time is enough.
export const growth = 1200
export type Status = 'empty' | 'dry' | 'growing' | 'ripe'

export function status(bed: Bed, at: number): Status {
  if (!bed) return 'empty'
  if (!bed.watered) return 'dry'
  return at >= bed.planted + growth ? 'ripe' : 'growing'
}
export const statuses = (s: State, at: number) => (s.garden ?? []).map((bed) => status(bed, at))
export const minutesLeft = (bed: NonNullable<Bed>, at: number) =>
  Math.max(0, Math.ceil((bed.planted + growth - at) / 60))

const needs: Record<string, Status> = { plant: 'empty', water: 'dry', harvest: 'ripe' }
export const isGarden = (action: string) => action === 'till' || Object.hasOwn(needs, action)

// A bed number tends one bed. Null tends every bed that is ready for the action.
// Returns how many beds were worked.
export function tend(s: State, action: string, value: unknown, at: number) {
  if (action === 'till') {
    check(s.goal === 'kebun' && !s.garden, 'Pilih rencana kebun dulu di Agenda.')
    s.garden = Array.from({ length: 6 }, () => null)
    return 6
  }
  check(s.garden, 'Buka kebunmu dulu.')
  const beds = s.garden
  const chosen = value == null ? beds.map((_, i) => i) : [integer(value, beds.length - 1)]
  const ready = chosen.filter((i) => status(beds[i], at) === needs[action])
  check(ready.length, 'Petak itu belum siap untuk tindakan ini.')
  for (const i of ready) {
    if (action === 'plant') beds[i] = { planted: at, watered: false }
    else if (action === 'water') beds[i]!.watered = true
    else {
      // The replacement seed stays with the bed and never enters the bag.
      beds[i] = null
      s.bag++
    }
  }
  return ready.length
}
