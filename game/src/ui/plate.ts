import { friendship } from '../home/harjo.ts'
import { plates, type Motif } from '../home/plate.ts'
import { address, type State } from '../home/state.ts'
import { button } from './button.ts'

export function workshop(s: State, book = false) {
  if (!s.plot || !s.harjo || friendship(s.harjo) !== 'Sahabat') return ''
  const current = s.harjo.motif ?? 'plain'
  const { name, color, path } = plates[current]
  const preview = `<svg role="img" aria-label="Papan ${address(s.plot)} · ${name}" viewBox="0 0 512 128" width="100%">
    <rect x="8" y="8" width="496" height="112" rx="6" fill="${color}" stroke="#ffce78" stroke-width="8"/>
    <g fill="#ffce78"><path d="${path}"/><path transform="translate(512 0) scale(-1 1)" d="${path}"/></g>
    <text x="256" y="84" text-anchor="middle" fill="#fff8dc" font-size="54" font-weight="bold">${address(s.plot)}</text>
  </svg>`
  if (book) return `<p>Papan alamat · ${name}</p>${preview}`
  const choices = (Object.keys(plates) as Motif[]).map(id =>
    button('carve-' + id, plates[id].name, '', current === id)).join('')
  return `<section id="workshop"><h3>Ukir papan bersama</h3>
    <p>“Kamu pilih motifnya, aku bantu pahat tepinya.”</p>${preview}
    <p>Terpasang · ${name}. Pilih untuk mengganti papan rumahmu secara gratis.</p>${choices}</section>`
}
