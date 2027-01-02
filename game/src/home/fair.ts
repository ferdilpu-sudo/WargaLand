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
  if (value && typeof value === 'object') return setSharing(s, value)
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

// Consent belongs to this fair only. Never carry it over to a new sample.
function setSharing(s: State, value: object) {
  const { start, share } = value as { start?: unknown; share?: unknown }
  check(s.fair && s.fair.start === start && typeof share === 'boolean', 'Periksa kenangan pasar malam.')
  check(!!s.fair.shared !== share, 'Pilihan sudah tersimpan.')
  s.fair.shared = share
}

export type Memory = { plot: number; start: number }
let board: Memory[] = []
export function setMemories(latest: Memory[] = []) {
  board = latest
}

export function published(s: State, at: number) {
  const entries = board.filter(row => row.plot !== s.plot)
  if (s.plot && s.fair?.shared && fairWindow(s.fair.start).end <= at)
    entries.push({ plot: s.plot, start: s.fair.start })
  return entries.sort((a, b) => b.start - a.start || a.plot - b.plot)
}
