import { check } from './plan.ts'
import { standard } from './decor.ts'
import type { State } from './state.ts'

export const guests = { harjo: 'Pak Harjo', sari: 'Bu Sari' }
export const dishes = { cassava: 'Singkong rebus', chips: 'Keripik' }

// A single private event. Retain only the keepsake, never a permission or reservation.
export function celebrate(s: State, value: unknown, at: number) {
  check(s.terrace?.done && !s.job, 'Resmikan teras dan selesaikan tugas dahulu.')
  check(!s.celebration, 'Syukuran sudah selesai.')
  const { guest, dish } = (value ?? {}) as Record<string, unknown>
  check(guest === 'harjo' || guest === 'sari', 'Pilih satu tamu.')
  check(dish === 'cassava' || dish === 'chips', 'Pilih satu hidangan.')
  if (dish === 'cassava') {
    check(s.bag >= 2, 'Perlu dua singkong di tas.')
    s.bag -= 2
  } else {
    check(s.chipBag, 'Perlu satu bungkus keripik di tas.')
    s.chipBag--
  }
  s.celebration = { guest, dish, at, avatar: s.avatar ?? 'female', style: { ...(s.terrace.style ?? standard) } }
}
