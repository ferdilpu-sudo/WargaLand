import { realDay } from './clock.ts'
import { bond, canHost, whereabouts } from './harjo.ts'
import type { State } from './state.ts'

export function friendStep(s: State, at: number) {
  const h = bond(s)
  if (s.job) return 'Selesaikan tugas bangunan dahulu.'
  const capped = h.day === realDay(at) && h.points >= 10
  if (capped && h.hosted) return 'Batas kedekatan hari ini tercapai. Coba lagi setelah pukul 00.00 WITA.'
  if (!h.hosted && canHost(s, at)) return 'Sekarang sore. Jamu Pak Harjo dengan dua singkong.'
  const location = whereabouts(at).place
  const chat = capped ? '' : `Temui Pak Harjo di ${location} untuk membahas topik baru. `
  if (h.hosted) return chat.trim() + ' Kamu juga bisa menjamunya lagi pada sore hari.'
  const missing = 2 - s.feast - s.bag
  const prepare = missing > 0 ? `Siapkan ${missing} singkong lagi. ` : ''
  return chat + prepare + 'Jamuan tersedia pukul 16.00–21.00 waktu desa.'
}
