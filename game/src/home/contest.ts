import { setSharing } from './consent.ts'
import { fairWindow } from './fair.ts'
import { check } from './plan.ts'
import type { State } from './state.ts'

export function yardScore(s: State) {
  const tended = s.garden?.filter(bed => bed?.watered).length ?? 0
  return s.terrace?.done ? 6 : tended
}

export const medal = (score: number) => score >= 6 ? 'Emas' : score >= 3 ? 'Perak' : 'Perunggu'

export function contest(s: State, value: unknown, at: number) {
  const previous = s.contest
  if (value && typeof value === 'object') return setSharing(previous, value)
  if (value === 'show' || value === 'hide') {
    check(previous && previous.visible !== (value === 'show'), 'Periksa status pita lomba.')
    previous.visible = value === 'show'
    return
  }
  const { start, open } = fairWindow(at)
  check(open && value === start, 'Periksa jadwal lomba halaman.')
  check(!previous || previous.start < start, 'Halaman sudah dinilai pekan ini.')
  check(!s.job, 'Selesaikan tugas bangunanmu dulu.')
  const score = yardScore(s)
  check(score, 'Siram tanaman atau resmikan teras dahulu.')
  s.contest = { start, score, best: Math.max(previous?.best ?? 0, score), visible: previous?.visible ?? true }
}
