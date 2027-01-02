import { villageTime } from '../home/clock.ts'
import { shelf } from '../home/kitchen.ts'
import { oilPrice } from '../home/market.ts'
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

export function marginHistory(s: State) {
  if (!unlocked(s)) return ''
  const rows = (s.margins ?? []).slice().reverse().map(({ unit, fee, cassava, at }) => {
    const cost = cassava + oilPrice / 2
    const margin = unit - fee - cost
    const label = margin > 0 ? 'Laba' : margin < 0 ? 'Rugi' : 'Impas'
    return `<li><b>${label} ${rupiah(Math.abs(margin))}</b> · ${villageTime(at).label} desa<br>Jual ${rupiah(unit)} − biaya ${rupiah(fee)} − bahan ${rupiah(cost)}</li>`
  })
  return `<details id="margins"><summary>Riwayat margin · ${rows.length} bungkus</summary>
    <p>Lima penjualan terbaru, sebelum tenaga. Nilai bahan memakai harga beli singkong saat terjual atau saat dijadwalkan, ditambah setengah minyak.</p>
    ${rows.length ? `<ol>${rows.join('')}</ol>` : '<p>Belum ada penjualan keripik yang tercatat sejak pembaruan.</p>'}</details>`
}
