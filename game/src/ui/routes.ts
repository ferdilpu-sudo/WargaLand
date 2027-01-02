import { canRetrace, landmarks, route } from '../home/explore.ts'
import type { State } from '../home/state.ts'
import { sites } from '../home/village.ts'
import { button } from './button.ts'

export function routeMap(s: State, online: boolean) {
  if (!online || s.stage !== 'home') return ''
  const unlocked = canRetrace(s)
  const pins: string[] = []
  const legend: string[] = []
  for (const [index, site] of route.entries()) {
    const found = s.discoveries?.[site] !== undefined
    const x = 160 + sites[site] * 5
    const n = index + 1
    pins.push(`<g transform="translate(${x} 23)">
      <circle r="11" stroke="#086557" stroke-width="2" fill="${found ? '#086557' : 'white'}"/>
      <text y="5" text-anchor="middle" fill="${found ? 'white' : '#086557'}">${found ? n : '?'}</text></g>`)
    if (found) {
      const label = n + ' · ' + landmarks[site]
      legend.push(unlocked ? button('route-' + site, label) : `<li>${label}</li>`)
    }
  }
  const hint = unlocked ? 'Pilih penanda di daftar untuk berjalan ke sana.' : 'Tingkat 2 Menjelajah membuka pintasan jalan kaki.'
  return `<section id="routes" aria-label="Rute desa">
    <h2>Rute desa · ${legend.length}/${route.length}</h2>
    <svg viewBox="0 0 320 64" width="100%" aria-hidden="true" font-size="14" font-weight="bold">
      <path d="M10 23H310M160 23V42" stroke="#9c8158" stroke-width="5"/>
      ${pins.join('')}<text x="160" y="58" text-anchor="middle" fill="#174e43">Rumahmu</text>
    </svg>
    <p>${hint}</p>${unlocked ? legend.join('') : '<ul>' + legend.join('') + '</ul>'}
    </section>`
}
