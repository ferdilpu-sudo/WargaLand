import { setSharing } from './consent.ts'
import { check } from './plan.ts'
import type { State } from './state.ts'

// First Saturday after the Unix epoch at 18:00 WITA. Each fair ends Monday at midnight.
const first = Date.UTC(1970, 0, 3, 10) / 1000
const week = 7 * 86400
export function fairWindow(at: number) {
  const start = first + Math.floor((at - first) / week) * week
  const end = start + 30 * 3600
  return { start, end, open: at < end, next: start + week }
}

export function nightMarket(s: State, value: unknown, at: number) {
  if (value && typeof value === 'object') return setSharing(s.fair, value)
  if (value === 'off' || value === 'sea' || value === 'sunset') {
    check(s.fair && value !== s.fair.lantern, 'Pilih lampion lain setelah ikut pasar malam.')
    s.fair.lantern = value
    return
  }
  const { open, start } = fairWindow(at)
  check(open && value === start, 'Periksa jadwal pasar malam di Agenda.')
  check(!s.job, 'Selesaikan tugas bangunanmu dulu.')
  check(!s.fair || s.fair.start < start, 'Kamu sudah ikut pasar malam pekan ini.')
  check(s.chipBag, 'Perlu satu bungkus keripik di tas.')
  s.chipBag--
  s.fair = { start, count: (s.fair?.count ?? 0) + 1, lantern: s.fair?.lantern ?? 'sunset' }
}
