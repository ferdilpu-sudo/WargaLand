import { fairWindow } from './fair.ts'
import { harvestWindow } from './festival.ts'
import { statuses } from './garden.ts'
import { bond, canDine } from './harjo.ts'
import type { State } from './state.ts'

export function homeSummary(s: State, at: number) {
  const ripe = statuses(s, at).filter(status => status === 'ripe').length
  const ready = []
  if (ripe) ready.push(`${ripe} petak siap panen`)
  if (s.chips) ready.push(`${s.chips} bungkus keripik di rak peti`)
  if (s.parcel) ready.push(`${s.parcel} bungkus di paket klaim`)
  const news = []
  if (harvestWindow(at).open) news.push('Festival panen berlangsung')
  if (fairWindow(at).open) news.push('Pasar malam buka')
  const invited = canDine(bond(s), at)
  const lines = [
    ready.join(' · ') || 'Belum ada hasil siap diambil.',
    news.join(' · ') || 'Festival panen dan pasar malam sedang tutup.',
  ]
  if (invited) lines.push('Pak Harjo mengajakmu makan hari ini.')
  if (ripe) return { lines, place: 'garden', label: 'Ke kebun singkong' }
  if (s.chips || s.parcel) return { lines, place: 'chest', label: 'Periksa rak peti' }
  if (invited) return { lines, place: 'harjo', label: 'Temui Pak Harjo untuk makan' }
  return { lines, place: 'warung', label: 'Mampir ke warung' }
}
