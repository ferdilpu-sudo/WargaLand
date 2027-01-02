import { manualEstimate } from '../home/margins.ts'
import { marginHistory, marginLabel } from './margins.ts'
import { customers, progress } from '../home/catering.ts'
import { now } from '../home/clock.ts'
import { stall } from '../home/warung.ts'
import { stallOrders, stallUnlocked } from '../home/table.ts'
import { marketFee as fee, maxUnit, examplePrice } from '../home/market.ts'
import type { Command, Offer, State } from '../home/state.ts'
import { rupiah } from './harvest.ts'
import { button } from './button.ts'
import './board.css'

export function stallEntry(s: State) {
  if (s.homeStall)
    return (
      '<h2>Lapak rumah · Keripik</h2><p>' +
      (s.listing ? 'Buka' : 'Tutup · Titipkan stok untuk membuka kembali') +
      '</p>'
    )
  if (!stallUnlocked(s)) return `<p>Lapak rumah level 4 · ${progress(s)}/${stallOrders} pesanan selesai</p>`
  return (
    '<h2>Rumah level 4</h2><p>Lapak permanen di depan rumah memakai stok titipan yang sama, termasuk dari Agenda. Buka selama ada stok, juga saat kamu keluar.</p>' +
    button('installStall', 'Pasang lapak permanen · Rp0')
  )
}

function seller(s: State) {
  if (!s.orders) return '<p>Selesaikan satu pesanan Bu Sari untuk berjualan.</p>'
  if (s.listing) {
    const { unit, quantity } = s.listing
    return (
      `<p>${s.homeStall ? 'Lapakmu' : 'Mejamu'} · ${quantity} bungkus × ${rupiah(unit)}. Bersih ${rupiah(unit - fee(unit))} per bungkus.</p>` +
      button('returnChips', 'Tarik sisa ke tas')
    )
  }
  if (!s.chipBag) return '<p>Ambil keripik dari rak peti ke tas untuk berjualan.</p>'
  return `<fieldset id="consign"><legend>Titip jual dari tas</legend>
 <label>Jumlah dari ${s.chipBag} bungkus<input id="packs" type="number" inputmode="numeric" min="1" max="${s.chipBag}" value="${Math.min(2, s.chipBag)}" required></label>
 <label>Harga satuan (Rp)<input id="unit" type="number" inputmode="numeric" min="1" max="${maxUnit}" value="${examplePrice}" required></label>
 <p>Biaya 5% per bungkus terjual. Stok dikunci sampai terjual atau ditarik.</p>
 <output for="packs unit" aria-live="polite"></output>${button('listChips', 'Konfirmasi titip jual', 'primary', true)}</fieldset>`
}

function row(s: State, o: Offer) {
  const key = `pack-${o.plot}-${o.ticket}-${o.unit}`
  return (
    `<p>${o.homeStall ? 'Lapak rumah · ' : ''}Kavling ${o.plot} · ${o.quantity} bungkus · ${rupiah(o.unit)} per bungkus</p>` +
    button(key, 'Beli 1 ke tas · −' + rupiah(o.unit), '', s.balance < o.unit)
  )
}
export function homeStalls(s: State) {
  const offers = stall(now()).tables ?? []
  const others = offers.filter((o) => o.homeStall && o.plot !== s.plot)
  const last = s.purchase
  return (
    '<section id="home-stalls"><h1>Lapak keripik warga</h1>' +
    button('refresh', 'Perbarui stok lapak') +
    (last ? `<p>Pembelian keripik terakhir · Kavling ${last.plot} · ${rupiah(last.unit)}</p>` : '') +
    (others.map((o) => row(s, o)).join('') || '<p>Belum ada lapak tetangga yang buka.</p>') +
    (s.homeStall ? stallEntry(s) + seller(s) + marginHistory(s) : '') +
    button('live', 'Kembali ke jalan') +
    button('house', 'Pulang') +
    '</section>'
  )
}

export function board(s: State, offers: Offer[] = []) {
  const others = offers.filter((o) => o.plot !== s.plot)
  return (
    '<section id="board"><h2>Meja pasar umum</h2>' +
    `<p>Kebun ${(s.orders ?? 0) - (s.kitchenOrders ?? 0)} · Dapur ${s.kitchenOrders ?? 0} · Pembeli keripik berbeda ${customers(s)}. Setiap pembeli dihitung sekali.</p>` +
    stallEntry(s) +
    seller(s) +
    marginHistory(s) +
    (s.sale
      ? `<p>Terjual terakhir · ${rupiah(s.sale.unit)} − ${rupiah(s.sale.fee)} biaya · masuk ${rupiah(s.sale.unit - s.sale.fee)}</p>`
      : '') +
    (s.purchase
      ? `<p>Pembelian keripik terakhir · Kavling ${s.purchase.plot} · ${rupiah(s.purchase.unit)}</p>`
      : '') +
    '<h3>Keripik warga</h3>' +
    (others.map((o) => row(s, o)).join('') || '<p>Belum ada penawaran warga lain.</p>') +
    '</section>'
  )
}

const amount = (id: string) => document.querySelector<HTMLInputElement>('#consign #' + id)!.valueAsNumber
export function boardCommand(key: string): Command | undefined {
  if (key === 'installStall') return { action: key }
  if (key === 'returnChips') return { action: key }
  if (key === 'listChips') return { action: key, value: { unit: amount('unit'), quantity: amount('packs') } }
  const parts = /^pack-(\d+)-(\d+)-(\d+)$/.exec(key)
  if (parts)
    return {
      action: 'buyChips',
      value: { plot: Number(parts[1]), ticket: Number(parts[2]), unit: Number(parts[3]) },
    }
}

export function bindBoard(root: HTMLElement) {
  const form = root.querySelector<HTMLFieldSetElement>('#consign')
  if (!form) return
  function update() {
    const count = amount('packs'),
      unit = amount('unit')
    const valid = Array.from(form!.querySelectorAll('input')).every((input) => input.validity.valid)
    const estimate = valid ? manualEstimate(unit, count, stall(now()).marketReference) : undefined
    form!.querySelector('button')!.disabled = !estimate
    const output = form!.querySelector('output')!
    if (!estimate) {
      output.textContent = 'Periksa jumlah dan harga satuan.'
      return
    }
    const sales = `${count} × ${rupiah(unit)} · biaya ${rupiah(estimate.fee)} · bersih jika habis ${rupiah(estimate.net)}.`
    output.textContent = sales + (estimate.margin
      ? ` Estimasi bahan ${rupiah(estimate.margin.cost)}. ${marginLabel(estimate.margin.profit)} sebelum tenaga. Nilai bahan mengikuti harga saat terjual.`
      : ' Estimasi bahan belum tersedia.')
  }
  form.oninput = update
  update()
}
