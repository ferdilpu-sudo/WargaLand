import type { State, TerraceStyle } from './state.ts'
import { check } from './plan.ts'
import { rank } from './skills.ts'

export const finishes = [
  { name: 'Tanah liat', floor: [0xe2a15f, 0xd9935a], wood: 0x824323, trim: 0xffc675 },
  { name: 'Jati', floor: [0xb87b50, 0xa46743], wood: 0x58301f, trim: 0xe6a948 },
  { name: 'Pesisir', floor: [0xe4d9b4, 0xcdc9a7], wood: 0x13655f, trim: 0xffda82 },
] as const
export const motifs = ['Polos', 'Belah ketupat', 'Gelang'] as const
export const standard: TerraceStyle = { finish: 0, motif: 0 }
export const unlocked = (s: State) => rank(s.xp?.carpentry).level >= 2
export const describe = (style: TerraceStyle) => finishes[style.finish].name + ' · ' + motifs[style.motif]

export function decorate(s: State, value: unknown) {
  check(
    s.terrace?.done && unlocked(s) && !s.job,
    'Perlu teras resmi, Pertukangan tingkat 2 dan tugas selesai.',
  )
  const current = s.terrace.style ?? standard
  if (value === 'save') {
    s.savedTerrace = { ...current }
    return
  }
  if (value === 'restore') {
    check(s.savedTerrace, 'Belum ada modul tersimpan.')
    s.terrace.style = { ...s.savedTerrace }
    return
  }
  check(typeof value === 'string')
  const choice = /^(finish|motif)([0-2])$/.exec(value)
  check(choice, 'Pilihan teras tidak tersedia.')
  s.terrace.style = { ...current, [choice[1]]: Number(choice[2]) }
}
