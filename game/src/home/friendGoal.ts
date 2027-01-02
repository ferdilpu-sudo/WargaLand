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

export function snackStep(s: State): { tip?: string; place?: 'harjo' | 'balai' | 'chest' } {
  if (s.job) return { tip: 'Selesaikan tugas bangunan dahulu.' }
  switch (bond(s).snack) {
    case 'accepted':
      if (s.chipBag) return { tip: 'Bagikan satu bungkus keripik di balai. Tidak perlu menunggu pasar malam.', place: 'balai' }
      if (s.chips) return { tip: 'Ambil keripik dari rak peti ke tas.', place: 'chest' }
      if (s.parcel) return { tip: 'Pindahkan paket klaim ke rak peti lalu ambil keripik ke tas.', place: 'chest' }
      return { tip: 'Siapkan keripik di Dapur keripik dalam Agenda. Bawa satu bungkus di tas.' }
    case 'shared':
      return { tip: 'Kembali ke Pak Harjo dan ceritakan pertemuan di balai.', place: 'harjo' }
    case 'done':
      return { place: 'harjo' }
    default:
      return { tip: 'Temui Pak Harjo dan terima permintaan Kudapan kerja bakti tanpa tenggat.', place: 'harjo' }
  }
}
