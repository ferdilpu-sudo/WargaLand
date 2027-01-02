import { realDay } from './clock.ts'
import type { State } from './state.ts'

export const helpLimit = 3
// Ten goodwill for the first finished task at each site, for three sites a day.
export function thank(s: State, plot: number | null, at: number) {
  const day = realDay(at)
  const helped = (s.helped ??= { day, count: 0, plots: [] })
  if (helped.day !== day) Object.assign(helped, { day, count: 0 })
  if (helped.count >= helpLimit || (plot !== null && helped.plots.includes(plot))) return
  // Weekly hall participation is deduplicated by its event, independently of terrace plots.
  if (plot !== null) helped.plots.push(plot)
  helped.count++
  s.harmony = (s.harmony ?? 0) + 10
}
