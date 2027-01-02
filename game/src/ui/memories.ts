import { now } from '../home/clock.ts'
import { published } from '../home/memories.ts'
import { address, type State } from '../home/state.ts'
import { button } from './button.ts'

const day = (at: number) => new Date(at * 1000).toLocaleDateString('id-ID', {
  dateStyle: 'long', timeZone: 'Asia/Makassar',
})

const names = { fair: 'Pasar malam', festival: 'Festival panen', contest: 'Lomba halaman', community: 'Kerja bakti balai' }

function consent(s: State, event: keyof typeof names) {
  const receipt = s[event]
  if (!receipt || !s.plot) return ''
  const { start, shared } = receipt
  const key = event === 'fair' ? 'memory-' : 'memory-' + event + '-'
  const label = (shared ? 'Tarik izin' : 'Bagikan ke papan kampung') + ' · ' + names[event]
  return `<p>${names[event]} · ${shared ? 'Diizinkan' : 'Pribadi'} · ${address(s.plot)} · ${day(start)}</p>
    ${button(key + (shared ? 'hide' : 'share') + '-' + start, label)}`
}

export function memoryBoard(s: State) {
  const rows = published(s, now()).map(({ plot, start, event }) =>
    `<li>${names[event ?? 'fair']} · ${address(plot)} · ${day(start)}</li>`)
  const controls = consent(s, 'fair') + consent(s, 'festival') + consent(s, 'contest') + consent(s, 'community')
  return `<section id="memories"><h3>Papan kenangan kampung</h3>
    ${controls ? '<p>Setelah acara selesai, warga berkavling dapat melihat nama acara, alamat kavling dan tanggal mulai (WITA) jika kamu mengizinkan. Izin berakhir saat ditarik atau saat kamu ikut acara sejenis lagi.</p>' + controls : ''}
    ${rows.length ? `<ul>${rows.join('')}</ul>` : '<p>Belum ada kenangan yang dibagikan.</p>'}
    ${button('refresh', 'Perbarui papan')}</section>`
}
