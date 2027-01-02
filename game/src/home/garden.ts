import { practice, rank } from './skills.ts'
import { check, integer } from './plan.ts'
import type { Bed, State } from './state.ts'

export const gardenSize = 6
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
export const isGarden = (action: string) =>
  ['till', 'savePattern'].includes(action) || Object.hasOwn(needs, action)

export const canSavePattern = (s: State) => rank(s.xp?.farming).level >= 2

export function savePattern(s: State) {
  check(canSavePattern(s) && s.garden && s.garden.some(Boolean), 'Perlu Bertani tingkat 2 dan petak berisi tanaman.')
  s.plantingPattern = s.garden.flatMap((bed, i) => (bed ? [i] : []))
}

function selection(s: State, action: string, value: unknown) {
  const beds = s.garden!
  if (action === 'plant' && value === 'pattern') {
    check(canSavePattern(s) && s.plantingPattern?.length, 'Belum ada pola tanam.')
    return s.plantingPattern
  }
  return value == null ? beds.map((_, i) => i) : [integer(value, beds.length - 1)]
}

// A bed number tends one bed. Null tends every bed that is ready for the action.
// Returns how many beds were worked.
export function tend(s: State, action: string, value: unknown, at: number) {
  if (action === 'till') {
    check(s.goal === 'kebun' && !s.garden, 'Pilih rencana kebun dulu di Agenda.')
    s.garden = Array.from({ length: gardenSize }, () => null)
    return gardenSize
  }
  check(s.garden, 'Buka kebunmu dulu.')
  const beds = s.garden
  const chosen = selection(s, action, value)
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
  // One command may tend several beds, but earns one active reward.
  practice(s, 'farming', 'active')
  return ready.length
}
