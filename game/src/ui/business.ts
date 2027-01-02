import type { State } from '../home/state.ts'
import './business.css'

type Money = (n: number) => string
function receipt(s: State, rp: Money) {
  const sales = s.firstHarvest
  if (!sales && (s.stage === 'basket' || (s.stage === 'choice' && s.bag === 6)))
    return '<p>Belum ada singkong yang terjual.</p>'
  if (!sales) return '<p>Belum ada penjualan tercatat. Riwayat sebelum pembaruan tidak tersedia.</p>'
  return '<p>Terjual ke Bu Sari</p><strong>' + sales.sold + ' singkong · ' + rp(sales.income) + '</strong>'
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
    '</p>'
  root.insertBefore(card, root.lastElementChild)
}
