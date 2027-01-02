import { fairWindow } from './fair.ts'
import { harvestWindow } from './festival.ts'
import type { Memory } from './state.ts'

export type SharedEvents = {
  plot: number
  sharedStart?: number | null
  festivalStart?: number | null
  contestStart?: number | null
  communityStart?: number | null
}

// The board exposes attendance only. Weekly events share a clock, never consent.
export function closedMemories(row: SharedEvents, at: number) {
  const { plot, sharedStart, festivalStart, contestStart, communityStart } = row
  const entries: Memory[] = []
  if (sharedStart && fairWindow(sharedStart).end <= at)
    entries.push({ plot, start: sharedStart })
  if (festivalStart && harvestWindow(festivalStart).end <= at)
    entries.push({ plot, start: festivalStart, event: 'festival' })
  if (contestStart && fairWindow(contestStart).end <= at)
    entries.push({ plot, start: contestStart, event: 'contest' })
  if (communityStart && fairWindow(communityStart).end <= at)
    entries.push({ plot, start: communityStart, event: 'community' })
  return entries
}
