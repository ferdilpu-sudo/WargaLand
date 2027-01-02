import { fairWindow } from './fair.ts'
import { harvestWindow } from './festival.ts'
import type { Memory, State } from './state.ts'

let board: Memory[] = []
export function setMemories(latest: Memory[] = []) {
  board = latest
}

export function published(s: State, at: number) {
  const entries = board.filter(row => row.plot !== s.plot)
  if (s.plot && s.fair?.shared && fairWindow(s.fair.start).end <= at)
    entries.push({ plot: s.plot, start: s.fair.start })
  if (s.plot && s.festival?.shared && harvestWindow(s.festival.start).end <= at)
    entries.push({ plot: s.plot, start: s.festival.start, event: 'festival' })
  return entries.sort((a, b) => b.start - a.start || a.plot - b.plot)
}
