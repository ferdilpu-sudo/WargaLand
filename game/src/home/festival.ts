import { setSharing } from './consent.ts'
import { check } from './plan.ts'
import type { State } from './state.ts'

const offset = 8 * 3600
export function harvestWindow(at: number) {
  const local = new Date((at + offset) * 1000)
  const quarter = Math.floor(local.getUTCMonth() / 3)
  const first = (q: number) => Date.UTC(local.getUTCFullYear(), q * 3, 1) / 1000 - offset
  const start = first(quarter)
  const end = start + 7 * 86400
  return { start, end, open: at < end, next: first(quarter + 1), quarter }
}

// Update 30 stored the last season, but no individual story unlocks.
export function collected(last: State['festival']): number[] {
  if (!last) return []
  return last.stories ?? [harvestWindow(last.start).quarter]
}

export function festival(s: State, value: unknown, at: number) {
  const last = s.festival
  if (value && typeof value === 'object') return setSharing(last, value)
  if (value === 'show' || value === 'hide') {
    check(last && last.visible !== (value === 'show'), 'Periksa ornamen panen.')
    last.visible = value === 'show'
    return
  }
  const { start, open, quarter } = harvestWindow(at)
  check(open && value === start, 'Periksa jadwal festival panen.')
  check(!last || last.start < start, 'Sudah ikut musim ini.')
  check(!s.job, 'Selesaikan tugas bangunanmu dulu.')
  check(s.bag >= 1, 'Perlu satu singkong di tas.')
  s.bag--
  const stories = [...new Set([...collected(last), quarter])]
  s.festival = { stories, start, count: (last?.count ?? 0) + 1, visible: last?.visible ?? true }
}

// Include an ongoing festival. After closing, the same story returns next year.
export function storyWindows(at: number, found: readonly number[]) {
  let window = harvestWindow(at)
  if (!window.open) window = harvestWindow(window.next)
  const upcoming = []
  for (let i = 0; i < 4; i++) {
    if (!found.includes(window.quarter))
      upcoming.push({ ...window, open: window.start <= at })
    window = harvestWindow(window.next)
  }
  return upcoming
}
