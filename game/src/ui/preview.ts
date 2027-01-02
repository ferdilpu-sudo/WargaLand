import { bounds, type Plan } from '../home/plan.ts'
import { position } from './editor.ts'
import './preview.css'

function option(p: Plan, key: 'front' | 'back', label: string) {
  const next = position(p, key)
  const { w, d, front } = bounds(next)
  const id = 'yard-' + key
  return `<button data-key="${key}" aria-label="${label}" aria-describedby="${id}" aria-pressed="${p.z === next.z}">
    <svg aria-hidden="true" viewBox="0 0 12 18">
      <rect width="12" height="16" rx=".6" fill="#aed5a5"/>
      <rect x="1" y="1" width="10" height="13" stroke="#396856" stroke-width=".2" stroke-dasharray=".55 .35" fill="none"/>
      <rect x="${next.x}" y="${next.z}" width="${w}" height="${d}" rx=".3" fill="#bc542c" stroke="#733518" stroke-width=".2"/>
      <path d="M0 17h12" stroke="#47575a" stroke-width="2"/>
      <path d="M0 17h12" stroke="#fff5bb" stroke-width=".18" stroke-dasharray="1 .7"/>
    </svg>
    <span>${label}</span>
    <span id="${id}">Depan ${front} m<br>Belakang ${next.z} m</span>
  </button>`
}

export function compare(p: Plan) {
  return `<div class="positions" role="group" aria-label="Bandingkan posisi rumah">
    ${option(p, 'front', 'Dekat jalan')}${option(p, 'back', 'Agak mundur')}
  </div>`
}
