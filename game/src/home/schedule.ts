import { practice } from './skills.ts'
import { check, integer } from './plan.ts'
import type { State } from './state.ts'

export const waterSeconds = 300
export const limit = 3
export function nextWater(s: State) {
  return s.watering?.find((task) => !task.result)
}

// Project only on a fresh state copy. A later successful command persists the result
// alongside the bed. Repeating a read never awards inventory or advances growth.
export function settleWater(s: State, at: number) {
  for (const task of s.watering ?? []) {
    if (task.result || at < task.due) continue
    const bed = s.garden?.[task.index]
    if (!bed || bed.planted !== task.planted) task.result = 'changed'
    else if (bed.watered) task.result = 'manual'
    else {
      bed.watered = true
      task.result = 'watered'
      practice(s, 'farming', 'scheduled')
    }
  }
  return s
}

export function scheduleWater(s: State, value: unknown, at: number) {
  check(!s.job, 'Selesaikan tugas bangunanmu dulu.')
  check(!nextWater(s), 'Masih ada jadwal aktif.')
  check(Array.isArray(value) && value.length > 0 && value.length <= limit, 'Pilih satu sampai tiga petak.')
  check(new Set(value).size === value.length, 'Pilih tiap petak satu kali.')
  s.watering = value.map((id, i) => {
    const index = integer(id, 5)
    const bed = s.garden?.[index]
    check(bed && !bed.watered, 'Petak ini tidak perlu disiram.')
    return { index, planted: bed.planted, due: at + waterSeconds * (i + 1) }
  })
}
export function stopWater(s: State) {
  check(nextWater(s), 'Tidak ada jadwal aktif.')
  for (const task of s.watering!) task.result ??= 'cancelled'
}
