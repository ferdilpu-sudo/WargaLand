import { now } from '../home/clock.ts'
import { published } from '../home/fair.ts'
import { address, type State } from '../home/state.ts'
import { button } from './button.ts'

const day = (at: number) => new Date(at * 1000).toLocaleDateString('id-ID', {
  dateStyle: 'long', timeZone: 'Asia/Makassar',
})

function consent(s: State) {
  if (!s.fair || !s.plot) return ''
  const { start, shared } = s.fair
  const label = shared ? 'Tarik izin' : 'Bagikan ke papan kampung'
  return `<p>${shared ? 'Diizinkan' : 'Pribadi'} · ${address(s.plot)} · ${day(start)}</p>
    <p>Jika diizinkan, warga bisa melihat alamat kavling dan tanggal pasar (WITA) setelah acara berakhir. Izin berlaku sampai ditarik atau kamu ikut lagi.</p>
    ${button('memory-' + (shared ? 'hide' : 'share') + '-' + start, label)}`
}

export function memoryBoard(s: State) {
  const rows = published(s, now()).map(({ plot, start }) =>
    `<li>${address(plot)} · ${day(start)}</li>`)
  return `<section id="memories"><h3>Papan kenangan kampung</h3>
    <p>Pasar malam · Sampel keripik</p>${consent(s)}
    ${rows.length ? `<ul>${rows.join('')}</ul>` : '<p>Belum ada kenangan yang dibagikan.</p>'}
    ${button('refresh', 'Perbarui papan')}</section>`
}
