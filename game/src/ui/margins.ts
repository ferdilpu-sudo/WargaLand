import { villageTime } from '../home/clock.ts'
import { shelf } from '../home/kitchen.ts'
import { marginReport } from '../home/margins.ts'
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

export function marginLabel(value: number) {
  if (!value) return 'Impas'
  return (value > 0 ? 'Laba ' : 'Rugi ') + rupiah(Math.abs(value))
}

export function marginHistory(s: State) {
  if (!unlocked(s)) return ''
  const report = marginReport(s.margins)
  const totals = `<p id="margin-totals"><b>${marginLabel(report.profit)} sebelum tenaga</b><br>
    Penjualan ${rupiah(report.gross)} − biaya ${rupiah(report.fees)}<br>
    Masuk ${rupiah(report.net)} − bahan ${rupiah(report.cost)}</p>`
  const rows = report.rows.map(({ unit, fee, at, cost, profit }) => {
    return `<li><b>${marginLabel(profit)}</b> · ${villageTime(at).label} desa<br>Jual ${rupiah(unit)} − biaya ${rupiah(fee)} − bahan ${rupiah(cost)}</li>`
  })
  return `<details id="margins"><summary>Riwayat margin · ${rows.length} bungkus</summary>
    <p>Lima penjualan terbaru, sebelum tenaga. Nilai bahan memakai harga beli singkong saat terjual atau saat dijadwalkan, ditambah setengah minyak.</p>
    ${rows.length ? `${totals}<ol>${rows.join('')}</ol>` : '<p>Belum ada penjualan keripik yang tercatat sejak pembaruan.</p>'}</details>`
}
