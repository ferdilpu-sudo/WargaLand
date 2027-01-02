import { chips, referencePrice, oilPrice, examplePrice, maxUnit } from '../home/market.ts'
import { price, type State } from '../home/state.ts'
import './business.css'

type Money = (n: number) => string
const scenarios = [
  { name: 'Seimbang', demand: 30, supply: 30 },
  { name: 'Permintaan tinggi', demand: 90, supply: 30 },
  { name: 'Pasokan tinggi', demand: 30, supply: 90 },
]

function receipt(s: State, rp: Money) {
  const sales = s.firstHarvest
  if (!sales && (s.stage === 'basket' || (s.stage === 'choice' && s.bag === 6)))
    return '<p>Belum ada singkong yang terjual.</p>'
  if (!sales) return '<p>Belum ada penjualan tercatat. Riwayat sebelum pembaruan tidak tersedia.</p>'
  return '<p>Terjual ke Bu Sari</p><strong>' + sales.sold + ' singkong · ' + rp(sales.income) + '</strong>'
}

function estimate(unit: number, index: number, rp: Money) {
  if (!Number.isSafeInteger(unit) || unit < 1 || unit > maxUnit)
    return '<p class="error">Masukkan harga rupiah bulat yang valid, minimal Rp1.</p>'
  const { demand, supply } = scenarios[index]
  const current = referencePrice(price, price, demand, supply)
  const { gross, fee, net, cost, profit } = chips(unit, current)
  const line = (label: string, value: number) => '<div><dt>' + label + '</dt><dd>' + rp(value) + '</dd></div>'
  return (
    '<p>Kebutuhan ' +
    demand +
    ' · pasokan ' +
    supply +
    '. Acuan singkong dari ' +
    rp(price) +
    ' menjadi ' +
    rp(current) +
    ' dalam 30 menit.</p>' +
    '<dl>' +
    line('2 singkong', 2 * current) +
    line('1 minyak', oilPrice) +
    line('Total bahan', cost) +
    line('2 bungkus terjual', gross) +
    line('Biaya pasar 5% per bungkus', fee) +
    line('Hasil bersih', net) +
    '</dl>' +
    '<strong class="' +
    (profit < 0 ? 'error' : '') +
    '">' +
    (profit < 0 ? 'Rugi' : profit === 0 ? 'Impas' : 'Laba') +
    ' sebelum tenaga · ' +
    rp(Math.abs(profit)) +
    '</strong>'
  )
}

export function mountBusiness(root: HTMLElement, s: State, rp: Money) {
  const card = document.createElement('section')
  card.className = 'business'
  card.innerHTML =
    '<h2>Panen pertama</h2>' +
    receipt(s, rp) +
    '<p>Stok singkong · Tas ' +
    s.bag +
    ' · Peti ' +
    s.chest +
    '</p>' +
    '<details><summary>Simulasi laba keripik</summary>' +
    '<p>Satu kali masak menghasilkan dua bungkus. Singkong sendiri dihitung seharga bahan pengganti. Simulasi tidak memakai stok atau saldo.</p>' +
    '<label>Pasar contoh<select id="market-case">' +
    scenarios.map((x) => '<option>' + x.name + '</option>').join('') +
    '</select></label>' +
    '<label>Harga per bungkus (Rp)<input type="number" min="1" step="1" inputmode="numeric" value="' +
    examplePrice +
    '"></label>' +
    '<div role="status" aria-live="polite"></div></details>'
  const input = card.querySelector('input')!
  const market = card.querySelector('select')!
  const result = card.querySelector<HTMLElement>('[role=status]')!
  function update() {
    result.innerHTML = estimate(input.valueAsNumber, market.selectedIndex, rp)
  }
  input.oninput = update
  market.onchange = update
  update()
  root.insertBefore(card, root.lastElementChild)
}
