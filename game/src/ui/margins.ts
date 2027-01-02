import { marginReport } from '../home/margins.ts'
import { profitDetails } from './profit.ts'
import { villageTime } from '../home/clock.ts'
import { shelf } from '../home/kitchen.ts'
import { rank } from '../home/skills.ts'
import type { State } from '../home/state.ts'
import { rupiah } from './harvest.ts'

const unlocked = (s: State) => rank(s.xp?.trading).level >= 2

export function shelfLabels(s: State) {
  if (!unlocked(s)) return ''
  const free = shelf - (s.chips ?? 0)
  const waiting = s.parcel ?? 0
  const room = free >= 2 ? `Muat ${Math.floor(free / 2)} kali produksi` : 'Ambil keripik sebelum produksi berikutnya'
  return `<p id="shelf-labels"><b>Rak · ${free} tempat kosong</b> · ${room}
    <br>Stok lepas di tas · ${s.chipBag ?? 0} bungkus
    ${waiting ? `<br>Paket bisa masuk · ${Math.min(free, waiting)}/${waiting} bungkus` : ''}</p>`
}

export function salesHistory(s: State) {
  if (!unlocked(s)) return ''
  const rows = (s.margins ?? []).slice(-5).reverse().map(({ unit, fee, at }) =>
    `<li>${villageTime(at).label} · Masuk ${rupiah(unit - fee)} · Biaya ${rupiah(fee)}</li>`)
  return `<details id="margins"><summary>Riwayat penjualan · ${rows.length} bungkus</summary>
    ${rows.length ? `<ol>${rows.join('')}</ol>` : '<p>Belum ada penjualan tercatat.</p>'}</details>` + profitDetails(marginReport(s.margins), rows.length)
}

export function lastSale(s: State) {
  if (!s.sale) return ''
  const latest = s.margins?.at(-1)
  const breakdown = latest && !unlocked(s) ? profitDetails(marginReport([latest]), 1) : ''
  return `<p id="last-sale">Terjual terakhir · masuk ${rupiah(s.sale.unit - s.sale.fee)}</p>` + breakdown
}
