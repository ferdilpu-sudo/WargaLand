import { oilPrice } from '../home/market.ts'
import { rupiah } from './rupiah.ts'

type Totals = { gross: number; net: number; cost: number; profit: number }
export function profitDetails(t: Totals, count: number) {
  if (!count) return ''
  const result = t.profit === 0 ? 'Impas' : (t.profit > 0 ? 'Laba ' : 'Rugi ') + rupiah(Math.abs(t.profit))
  const oil = count * oilPrice / 2
  return `<details class="profit"><summary>Rincian hasil · ${count} terjual</summary>
    <p>Penjualan ${rupiah(t.gross)} − biaya pasar ${rupiah(t.gross - t.net)} = masuk ${rupiah(t.net)}.</p>
    <p>Singkong ${rupiah(t.cost - oil)} + minyak ${rupiah(oil)} = bahan ${rupiah(t.cost)}.</p>
    <p>Masuk ${rupiah(t.net)} − nilai bahan ${rupiah(t.cost)} = <b>${result}</b> sebelum tenaga.</p>
    <small>Nilai bahan memakai harga pengganti singkong dan setengah botol minyak per bungkus terjual.
    Ini perkiraan usaha. Saldo tidak dipotong lagi.</small></details>`
}
