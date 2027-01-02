import { chestConflict, chestPoint, positions } from '../home/interior.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'
import { rupiah } from './rupiah.ts'
import './interior.css'

function diagram(s: State, index: number, conflict?: string) {
  const { x, z } = chestPoint(s.plan, index)
  const door = s.plan.door * 40
  return `<svg viewBox="-4 -4 168 223" width="168" role="img" aria-label="Denah peti · ${positions[index]}">
    <defs><pattern id="clash" width="6" height="6" patternUnits="userSpaceOnUse">
      <rect width="6" height="6" fill="#8b2018"/><path d="M0 6L6 0" stroke="#ef9d85"/></pattern></defs>
    <rect width="160" height="200" fill="#f8e7c9" stroke="#714725" stroke-width="4"/>
    <path d="M${door + 20} 200V150H80V26" fill="none" stroke="#cbe2d6" stroke-width="40"/>
    <rect x="5" y="8" width="51" height="86" rx="6" fill="#19655c"/>
    <rect x="10" y="14" width="41" height="14" rx="4" fill="#fff4da"/>
    <g font-size="11" font-weight="bold" text-anchor="middle">
      <text x="30" y="62" fill="white">Kasur</text>
      <text x="${door + 20}" y="215" fill="#173c34">Pintu</text>
      <g transform="translate(${80 + x * 40} ${100 + z * 40})">
        <rect x="-24" y="-16" width="48" height="32" rx="4" fill="${conflict ? 'url(#clash)' : '#824011'}"/>
        <text y="4" fill="white">Peti</text>
      </g>
    </g></svg>`
}

export function interior(s: State) {
  if (s.stage !== 'home') return ''
  const current = s.chestSlot ?? 0
  const index = s.chestDraft ?? current
  const conflict = chestConflict(s.plan, index)
  const reason = conflict || (s.job || s.resting ? 'Selesaikan tugas atau istirahat dahulu.' : '')
  const options = positions.map((name, i) => button('layout-' + i, name, '', i === index))
  return `<details id="interior" ${s.chestDraft !== undefined ? 'open' : ''}>
    <summary>Atur letak peti</summary><p>Terpasang · ${positions[current]}</p>
    ${diagram(s, index, conflict)}
    <p>Draf pribadi · ${positions[index]}</p>
    ${reason ? '<p class="error" role="alert">' + reason + '</p>' : '<p>Jalur terbuka · Pakai peti lama · Rp0 · Sisa ' + rupiah(s.balance) + '</p>'}
    ${s.chestDraft !== undefined ? button('applyLayout-' + index, 'Pasang peti', 'primary', !!reason || current === index) + button('discardChest', 'Batalkan draf') : ''}
    <p>Pilih posisi untuk melihat denah. Isi peti tetap aman.</p>${options.join('')}
    </details>`
}

export function layoutCommand(key: string) {
  const match = /^(layout|applyLayout)-(\d+)$/.exec(key)
  if (match) return { action: match[1] === 'layout' ? 'draftChest' : 'moveChest', value: Number(match[2]) }
}
