import { button } from './button.ts'
import { landmarks, route } from '../home/explore.ts'
import { villageTime } from '../home/clock.ts'
import type { State } from '../home/state.ts'

export function album(s: State) {
  const found = route.flatMap((site) => {
    const at = s.discoveries?.[site]
    if (at === undefined) return []
    const { period, label } = villageTime(at)
    return [`<li>${landmarks[site]} · ${period} ${label}</li>`]
  })
  return `<section id="album"><details><summary>Album temuan · ${found.length}/${route.length} lokasi</summary>
    <p>Waktu desa saat pertama tiba.</p><ul>${found.join('')}</ul>
    ${found.length < route.length ? '<p>Kunjungi warung, balai dan papan kerja bakti. Mandi di sumur dan temui Pak Harjo pada waktu berbeda.</p>' : '<p>Semua lokasi desa ditemukan.</p>'}
    ${button('map', 'Lihat rute desa di Peta')}
    </details></section>`
}
