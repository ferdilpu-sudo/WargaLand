import { wage } from '../home/terrace.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'
import { rupiah } from './harvest.ts'

function earn(s: State) {
  if (s.job) return 'Selesaikan tugas bangunan dahulu.'
  if (s.bag) return 'Periksa harga dan stok sebelum menjual singkong.' + button('go-warung', 'Ke Warung Bu Sari')
  if (s.chest) return 'Ambil singkong dari peti untuk dijual.' + button('go-chest', 'Ke peti')
  if (s.garden) return 'Panen singkong untuk dijual ke Bu Sari.' + button('go-garden', 'Periksa kebun')
  return 'Buka kebun lewat rencana Kebun untuk menanam singkong.'
}

function ready(s: State) {
  if (s.job) return 'Selesaikan tugas bangunan dahulu.'
  if (s.goal !== 'teras') return 'Pilih rencana Teras di atas Buku Warga untuk meninjau biaya.'
  return button('go-terrace', 'Tinjau biaya teras')
}

export function savingsAdvice(s: State, target: number) {
  if (s.terrace) return '<p>Bahan teras sudah dibayar.</p>'
  const left = s.balance - target
  const status = left < 0 ? 'Masih kurang ' + rupiah(-left) : 'Sisa setelah membeli bahan ' + rupiah(left)
  return `<section id="savings-goal">
    <p>Saldo ${rupiah(s.balance)} · Bahan ${rupiah(target)}</p>
    <p>${status}. Tukang opsional menambah ${rupiah(wage)} per tugas.</p>
    <p>Saldo tetap bisa dipakai sampai kamu menyetujui pembangunan.</p>
    ${left < 0 ? earn(s) : ready(s)}</section>`
}
