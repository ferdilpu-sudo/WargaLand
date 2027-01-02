import { rates } from '../home/market.ts'
import type { Command, Quote, State } from '../home/state.ts'
import { now } from '../home/clock.ts'
import { button } from './button.ts'
import { rupiah } from './harvest.ts'

// Use the terms on the displayed panel, even if another background read just finished.
export function marketCommand(key: string): Command | undefined {
  if (!['buy', 'supply', 'supplyOne', 'backup', 'accept'].includes(key)) return
  const panel = document.querySelector<HTMLElement>('#stall')
  if (!panel) return
  const action = key === 'supplyOne' ? 'supply' : key
  const quantity = key === 'supplyOne' ? 1 : Number(panel.dataset.amount)
  const token = panel.dataset.offer
  if (!token) return { action, value: action === 'supply' ? quantity : null }
  return { action, value: action === 'supply' ? { token, quantity } : { token } }
}

export function prices(q: Quote) {
  const change = q.current - q.previous
  const delta = change === 0 ? 'tetap' : (change > 0 ? 'naik ' : 'turun ') + rupiah(Math.abs(change))
  const time = Math.max(0, q.expires - now())
  return `<p>Acuan ${rupiah(q.current)} · ${delta}. Biaya Rp0.</p>
 <p id="offer-time" data-end="${q.expires}">${remaining(time)}</p>`
}
function remaining(time: number) {
  return time > 0
    ? 'Harga terkunci · ' + time + ' detik'
    : 'Penawaran berakhir. Perbarui harga sebelum memilih.'
}
export function tickOffer() {
  const label = document.querySelector<HTMLElement>('#offer-time')
  if (!label) return
  const time = Number(label.dataset.end) - now()
  const next = remaining(time)
  if (label.textContent !== next) label.textContent = next
  if (time <= 0)
    document
      .querySelectorAll<HTMLButtonElement>('main [data-quoted] button')
      .forEach((b) => (b.disabled = true))
}
export function cooperative(s: State, q: Quote, stock: number, quota: number) {
  const { buy, backup } = rates(q.reference)
  const left = 5 - q.backup
  const reserve =
    quota <= 0
      ? `<p>Kuota Bu Sari habis. Pembeli cadangan menerima ${left} lagi.</p>` +
        button('backup', 'Jual satu · +' + rupiah(backup), '', !left || !s.bag)
      : ''
  const reason = !stock
    ? 'Stok habis. Bantuan tersedia di balai.'
    : s.balance < buy
      ? 'Saldo belum cukup.'
      : 'Masuk ke tas.'
  return (
    `<h2>Koperasi</h2><p>${reason}</p>` +
    button('buy', 'Beli satu · −' + rupiah(buy), '', !stock || s.balance < buy) +
    reserve
  )
}

export function tradeReceipt(s: State) {
  const r = s.lastTrade
  if (!r) return ''
  const label =
    r.action === 'buy'
      ? 'Pembelian'
      : r.action === 'deliver'
        ? 'Pengiriman'
        : r.action === 'backup'
          ? 'Penjualan cadangan'
          : 'Penjualan'
  return `<p id="trade-receipt">${label} terakhir · ${r.quantity} × ${rupiah(r.unit)} = ${rupiah(r.unit * r.quantity)}</p>`
}
