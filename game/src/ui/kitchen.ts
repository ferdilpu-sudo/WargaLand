import { oilPrice } from '../home/market.ts'
import { cooking, seconds, shelf, unavailable } from '../home/kitchen.ts'
import { nextWater } from '../home/schedule.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'
import { rupiah } from './harvest.ts'

export function oilOffer(s: State) {
  return (
    '<h2>Minyak goreng</h2><p>Di dapur · ' +
    (s.oil ?? 0) +
    ' minyak</p>' +
    button('buyOil', 'Beli 1 minyak · ' + rupiah(oilPrice), '', s.balance < oilPrice || !!s.job) +
    button('agenda', 'Ke dapur di Agenda', 'link')
  )
}

export function pantry(s: State) {
  if (s.stage !== 'home') return ''
  return (
    `<h2>Persediaan dapur</h2><p>Minyak ${s.oil ?? 0} · Keripik di tas ${s.chipBag ?? 0} · Rak peti ${s.chips ?? 0}/${shelf}</p>` +
    (s.chips ? button('takeChips', `Ambil ${s.chips} bungkus ke tas`) : '') +
    (s.parcel
      ? `<p>Paket klaim · ${s.parcel} bungkus tanpa kedaluwarsa</p>` +
        button('claimChips', 'Pindahkan ke rak peti', '', s.chips === shelf)
      : '')
  )
}

export function kitchenPanel(s: State) {
  if (s.stage !== 'home') return ''
  const title = '<h2>Dapur keripik</h2>'
  const active = cooking(s)
  if (active)
    return (
      title +
      `<p>Disisihkan · 2 singkong dan 1 minyak</p><p data-water-due="${active.due}"></p>` +
      button('stopChips', 'Batalkan dan kembalikan bahan') +
      pantry(s)
    )
  const reason = unavailable(s)
  const destination = (s.chips ?? 0) + 2 > shelf ? 'paket klaim' : 'rak peti'
  const timing = nextWater(s) ? ' setelah penyiraman' : ''
  return (
    title +
    `<p>2 singkong + 1 minyak → 2 bungkus ke ${destination}.</p>
  <p>${seconds / 60} menit nyata${timing} · biaya tambahan Rp0. Bahan langsung disisihkan dari peti lalu tas. Tetap berjalan saat keluar.</p>
  <p>Stok bebas · ${s.chest + s.bag} singkong dan ${s.oil ?? 0} minyak</p>` +
    (reason ? '<p>' + reason + '</p>' : '') +
    button('makeChips', 'Olah 2 bungkus', 'primary', !!reason) +
    (!s.oil ? button('warung', 'Ke Warung Bu Sari') : '') +
    button('house', 'Kembali ke rumah', 'link') +
    pantry(s)
  )
}
export function batchSummary(s: State) {
  if (!s.batch) return ''
  const report = {
    cancelled: 'Bahan dikembalikan',
    chest: '2 bungkus masuk peti',
    parcel: '2 bungkus masuk paket klaim',
  }
  return button('agenda', 'Dapur · ' + (s.batch.result ? report[s.batch.result] : 'Produksi terjadwal'))
}
