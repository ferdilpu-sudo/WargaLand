import { guests, dishes } from '../home/celebration.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

export function celebration(s: State) {
  const event = s.celebration
  if (event) {
    const when = new Date(event.at * 1000).toLocaleDateString('id-ID', { dateStyle: 'long' })
    const story = event.guest === 'sari'
      ? 'Bu Sari membantu menata hidangan. “Besok teras ini cocok untuk sarapan!”'
      : 'Pak Harjo membawa teh. “Dulu baru patok, sekarang kita bisa duduk bersama.”'
    return `<section id="celebration"><h2>Kenangan syukuran</h2><p>${when} · ${dishes[event.dish]} bersama ${guests[event.guest]}</p>
      <blockquote>${story}</blockquote><p>Acara selesai. Tikar sudah digulung dan izin tamu berakhir.</p>
      ${button('partyPhoto', 'Lihat foto syukuran')}</section>`
  }
  const options = Object.entries(guests).map(([key, name]) =>
    `<h3>Undang hanya ${name}</h3>` +
    button('celebrate-' + key + '-cassava', 'Sajikan 2 singkong rebus', '', s.bag < 2 || !!s.job) +
    button('celebrate-' + key + '-chips', 'Sajikan 1 bungkus keripik', '', !s.chipBag || !!s.job)).join('')
  return `<section id="celebration"><h2>Syukuran teras</h2>
    <p>Sekali saja. Pilih Sajikan untuk menggelar tikar, mengundang satu tamu ke teras dan langsung memakai stok tas. Izin berakhir setelah makan.</p>
    <p>Tas · ${s.bag} singkong · ${s.chipBag ?? 0} bungkus keripik</p>
    ${s.job ? '<p>Selesaikan tugas dahulu.</p>' : ''}${options}</section>`
}
