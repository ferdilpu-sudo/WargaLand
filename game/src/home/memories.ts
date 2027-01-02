import { closedMemories } from './board.ts'
import type { Memory, State } from './state.ts'

let board: Memory[] = []
export function setMemories(latest: Memory[] = []) {
  board = latest
}

export function published(s: State, at: number) {
  const entries = board.filter(row => row.plot !== s.plot)
  if (s.plot) entries.push(...closedMemories({
    plot: s.plot,
    sharedStart: s.fair?.shared ? s.fair.start : null,
    festivalStart: s.festival?.shared ? s.festival.start : null,
    contestStart: s.contest?.shared ? s.contest.start : null,
    communityStart: s.community?.shared ? s.community.start : null,
  }, at))
  return entries.sort((a, b) => b.start - a.start || a.plot - b.plot)
}
