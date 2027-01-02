import { now } from '../home/clock.ts'
import { harvestPlan, terraceBudgets } from '../home/savings.ts'
import { stall } from '../home/warung.ts'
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

function harvestAdvice(s: State, target: number, online: boolean) {
  const plan = harvestPlan(s, target, online, stall(now()).marketReference)
  if (!plan) return '<p>Periksa harga di Warung untuk memperkirakan kebutuhan panen.</p>'
  const { sell, unit, stock, grow, rounds, beds } = plan
  const harvest = grow
    ? `Perlu panen ${grow} lagi · ${rounds} putaran jika semua ${beds} petak ditanami.`
    : 'Stok cukup tanpa panen tambahan.'
  return `<p id="harvest-plan">Perkiraan jual ${sell} singkong × ${rupiah(unit)}. Dari tas dan peti · ${stock}. ${harvest}
    Penjualan mengikuti harga dan kuota Warung saat transaksi.</p>`
}

function compareBuilders(s: State, online: boolean) {
  const budgets = terraceBudgets(s, online, stall(now()).marketReference)
  const rows = budgets.map(({ hired, total, wages, left, plan }) => {
    const label = hired ? `${hired} tugas tukang` : 'Tanpa tukang'
    const balance = left < 0 ? 'Kurang ' + rupiah(-left) : 'Sisa ' + rupiah(left)
    const sales = plan ? ` · jual ${plan.sell} singkong` +
      (plan.grow ? ` (panen ${plan.grow} lagi)` : ' dari stok') : ''
    return `<li><b>${label} · ${rupiah(total)}</b><br>Upah ${rupiah(wages)} · ${balance}${sales}</li>`
  })
  return `<details id="builder-budgets"><summary>Bandingkan biaya tukang</summary>
    <p>Total termasuk bahan yang belum dimiliki. Perkiraan jual mengikuti harga dan kuota Warung.</p>
    <ul>${rows.join('')}</ul><p>Pilih tugas tukang saat meninjau biaya teras.</p></details>`
}

export function savingsAdvice(s: State, target: number, online: boolean) {
  if (s.terrace) return '<p>Bahan teras sudah dibayar.</p>'
  const left = s.balance - target
  const status = left < 0 ? 'Masih kurang ' + rupiah(-left) : 'Sisa setelah membeli bahan ' + rupiah(left)
  return `<section id="savings-goal">
    <p>Saldo ${rupiah(s.balance)} · Bahan ${rupiah(target)}</p>
    <p>${status}. Tukang opsional menambah ${rupiah(wage)} per tugas.</p>
    <p>Saldo tetap bisa dipakai sampai kamu menyetujui pembangunan.</p>
    ${left < 0 ? harvestAdvice(s, target, online) : ''}
    ${compareBuilders(s, online)}
    ${left < 0 ? earn(s) : ready(s)}</section>`
}
