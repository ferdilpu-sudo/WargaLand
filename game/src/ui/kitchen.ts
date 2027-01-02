import { fallback, priceField } from './listingPreview.ts'
import { shelfLabels } from './margins.ts'
import { consignmentReport } from '../home/table.ts'
import { oilPrice } from '../home/market.ts'
import { holding, listingSeconds, cooking, seconds, shelf, unavailable } from '../home/kitchen.ts'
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
    shelfLabels(s) +
    (s.chips ? button('takeChips', `Ambil ${s.chips} bungkus ke tas`) : '') +
    (s.parcel
      ? `<p>Paket klaim · ${s.parcel} bungkus tanpa kedaluwarsa</p>` +
        button('claimChips', 'Pindahkan ke rak peti', '', s.chips === shelf)
      : '')
  )
}

export function kitchenPanel(s: State, online = false) {
  if (s.stage !== 'home') return ''
  const title = salesReport(s) + '<h2 id="kitchen-title" tabindex="-1">Dapur keripik</h2>'
  const active = cooking(s)
  const order = s.batch?.auto
  const pending =
    order && !order.stopped && (active || holding(s))
      ? `<p>Titip 2 bungkus × ${rupiah(order.unit)} · <span data-water-due="${order.due}"></span></p>` +
        button('stopListing', 'Batalkan titip jual saja')
      : ''
  if (holding(s))
    return title + '<p>Produksi selesai · 2 bungkus dicadangkan untuk penjualan.</p>' + pending + pantry(s)
  if (active)
    return (
      title +
      `<p>Disisihkan · 2 singkong dan 1 minyak</p><p data-water-due="${active.due}"></p>` +
      pending +
      button('stopChips', 'Batalkan dan kembalikan bahan') +
      pantry(s)
    )
  return options(s, online, title)
}

function options(s: State, online: boolean, title: string) {
  const order = s.batch?.auto
  const reason = unavailable(s)
  const destination = (s.chips ?? 0) + 2 > shelf ? 'paket klaim' : 'rak peti'
  const timing = nextWater(s) ? ' setelah penyiraman' : ''
  return (
    title +
    (order && !order.stopped && ['chest', 'parcel'].includes(s.batch!.result!)
      ? '<p>Meja tidak tersedia. Keripik disimpan.</p>'
      : '') +
    `<p>2 singkong + 1 minyak → 2 bungkus ke ${destination}.</p>
  <p>${seconds / 60} menit nyata${timing} · biaya tambahan Rp0. Bahan langsung disisihkan dari peti lalu tas. Tetap berjalan saat keluar.</p>
  <p>Stok bebas · ${s.chest + s.bag} singkong dan ${s.oil ?? 0} minyak</p>` +
    (reason ? '<p>' + reason + '</p>' : '') +
    listingForm(s, online, timing, !!reason) +
    button('makeChips', 'Olah 2 bungkus', 'primary', !!reason) +
    (!s.oil ? button('warung', 'Ke Warung Bu Sari') : '') +
    button('house', 'Kembali ke rumah', 'link') +
    pantry(s)
  )
}
export function batchSummary(s: State) {
  if (!s.batch) return ''
  const report = {
    held: '2 bungkus menunggu titip jual',
    listed: '2 bungkus sudah dititipkan',
    cancelled: 'Bahan dikembalikan',
    chest: '2 bungkus masuk peti',
    parcel: '2 bungkus masuk paket klaim',
  }
  return button('agenda', 'Dapur · ' + (s.batch.result ? report[s.batch.result] : 'Produksi terjadwal'))
}

function listingForm(s: State, online: boolean, timing: string, reason: boolean) {
  return online && s.orders && !s.listing && (!nextWater(s) || s.watering!.length === 1)
    ? `<fieldset id="auto-listing" data-after="${nextWater(s)?.due ?? 0}" data-blocked="${reason}">
      <legend>Olah lalu titip jual</legend>
      <p>${timing ? 'Sesudah penyiraman · ' : ''}Olah ${seconds / 60} + titip ${listingSeconds / 60} menit. <b data-duration></b></p>
      <p>Dua bungkus dikunci untuk penjualan. Jika meja penuh, hasil masuk ${fallback(s)}.</p>
      ${priceField('auto-unit')}
      <p>Biaya 5% dibulatkan per bungkus terjual. Uang masuk hanya setelah dibeli. Nilai singkong mengikuti harga beli di Warung saat jadwal dikonfirmasi.</p>` +
        button('makeAndList', 'Konfirmasi olah dan titip', '', !!reason) +
        '</fieldset>'
    : ''
}

function salesReport(s: State) {
  const report = consignmentReport(s)
  if (!report) return ''
  const { sold, remaining, returned, gross, fee, net, cost, profit } = report
  return `<section id="chip-report"><h2>Titipan otomatis terakhir</h2>
  <p>Terjual ${sold}/2 · ${s.homeStall ? 'Di lapak' : 'Di meja'} ${remaining} · Ditarik ${returned}</p>
  <p>Penjualan ${rupiah(gross)} − biaya pasar ${rupiah(fee)} = masuk ${rupiah(net)}</p>
  <p>Nilai bahan terjual ${rupiah(cost)} · Singkong dihitung dengan harga beli Warung saat dijadwalkan (${rupiah(s.lastConsignment!.cassava)} per buah) ditambah setengah minyak per bungkus.</p>
  <p><strong>${profit < 0 ? 'Rugi' : 'Laba'} sebelum tenaga ${rupiah(Math.abs(profit))}</strong></p></section>`
}
