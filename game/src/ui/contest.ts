import { medal, yardScore } from '../home/contest.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

export function contestCard(s: State) {
  const last = s.contest
  const score = yardScore(s)
  const award = last ? `<p>Nilai terakhir ${last.score}/6 · Rekor ${last.best}/6 · Pita ${medal(last.best)}</p>
    ${last.visible ? button('contest-hide', 'Lepas pita dari pintu') : button('contest-show', 'Pasang pita di pintu')}` : ''
  return `<section id="contest" data-last="${last?.start ?? 0}">
    <h3>Lomba halaman</h3>
    <p>Satu penilaian pribadi tiap pasar malam. Tiap tanaman tersiram bernilai satu. Teras resmi langsung mendapat enam.</p>
    <p>Perunggu 1–2 · Perak 3–5 · Emas 6</p>
    <p>Perkiraan saat ini · ${score}/6${s.job ? ' · Selesaikan tugas dahulu' : ''}</p>
    <meter aria-label="Perkiraan nilai halaman" value="${score}" max="6"></meter>
    <p id="contest-status"></p>
    ${button('contest-enter', 'Nilai halaman sekarang', '', !score || !!s.job)}${award}</section>`
}
