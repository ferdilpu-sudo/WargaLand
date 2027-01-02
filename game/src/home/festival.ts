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

export function festival(s: State, value: unknown, at: number) {
  const last = s.festival
  if (value === 'show' || value === 'hide') {
    check(last && last.visible !== (value === 'show'), 'Periksa ornamen panen.')
    last.visible = value === 'show'
    return
  }
  const { start, open } = harvestWindow(at)
  check(open && value === start, 'Periksa jadwal festival panen.')
  check(!last || last.start < start, 'Sudah ikut musim ini.')
  check(!s.job, 'Selesaikan tugas bangunanmu dulu.')
  check(s.bag >= 1, 'Perlu satu singkong di tas.')
  s.bag--
  s.festival = { start, count: (last?.count ?? 0) + 1, visible: last?.visible ?? true }
}
