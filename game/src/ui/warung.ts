import { board } from './board.ts'
import { oilOffer } from './kitchen.ts'
import { cooperative, prices, tradeReceipt } from './market.ts'
import { rates } from '../home/market.ts'
import { now, villageTime, type Period } from '../home/clock.ts'
import { price, type State } from '../home/state.ts'
import { activeOrder, capacity, orderSize, orderTime, stall, trusted } from '../home/warung.ts'
import { button, icon } from './button.ts'
import { rupiah } from './harvest.ts'

const scenes: Record<Period, string> = {
  pagi: 'Bu Sari baru pulang belanja bahan.',
  siang: 'Bu Sari sedang melayani makan siang.',
  sore: 'Bu Sari sedang menghitung stok.',
  malam: 'Warung malam masih buka.',
}

function greeting(s: State) {
  if (s.orders) return `“Kirimanmu selalu kutunggu. Sudah ${s.orders} pesanan beres.”`
  if (s.firstHarvest?.sold === 6) return '“Panen pertamamu laris semua. Mau jadi pemasokku?”'
  if (s.supplied) return '“Singkongmu bagus. Mau kupesan rutin?”'
  return '“Bawa singkong ke sini, nanti kubayar langsung.”'
}

const minutes = (due: number) => Math.ceil((due - now()) / 60)

function order(s: State, room: number, unit: number) {
  const active = activeOrder(s, now())
  if (active) {
    const short = active.quantity - s.bag
    return `<p id="order">Pesananmu ${active.quantity} singkong · sisa ${minutes(active.due)} menit nyata.${short > 0 ? ` Kurang ${short} di tas.` : ''}</p>
      ${button('deliver', `Antar pesanan · +${rupiah(active.quantity * (active.unit ?? price))}`, 'primary', short > 0)}
      ${button('release', 'Batalkan pesanan tanpa denda', 'link')}`
  }
  if (!trusted(s)) return '<p>Bu Sari menawarkan pesanan setelah penjualan pertamamu di sini.</p>'
  if (room < orderSize) return '<p>Belum ada pesanan baru. Warga memakan satu singkong per menit.</p>'
  return `<p id="order">Ada ${Math.floor(room / orderSize)} pesanan, masing-masing ${orderSize} singkong. Antar ke Warung Bu Sari. Tempat dan pembayaran dicadangkan untukmu selama ${orderTime / 60} menit nyata.</p>
    ${button('accept', `Terima pesanan · ${rupiah(orderSize * unit)}`, 'primary')}`
}

function selling(s: State, most: number, unit: number) {
  return (
    (most > 1 ? button('supplyOne', 'Jual satu · +' + rupiah(unit)) : '') +
    button(
      'supply',
      most ? `Jual ${most} · +${rupiah(most * unit)}` : s.bag ? 'Warung sedang penuh' : 'Tas kosong',
      '',
      !most,
    )
  )
}

export function warungPanel(s: State, online: boolean) {
  const { stock, reserved, room, quote, quota, tables } = stall(now())
  const back = button('house', 'Kembali', 'link')
  const title = '<h1>Warung Bu Sari</h1>'
  if (online && !quote) return title + button('refresh', 'Lihat penawaran') + back
  const most = Math.min(s.bag, room)
  const unit = quote ? rates(quote.reference).sell : price
  const contract = order(s, room, unit)
  const active = activeOrder(s, now())
  const extras = quote ? cooperative(s, quote, stock, quota) : ''
  const sales = (active ? '' : contract) + selling(s, most, unit) + extras
  return (
    title +
    `<p>${scenes[villageTime(now()).period]} ${greeting(s)}</p>
    <div class="stats"><span>${rupiah(unit)} per singkong</span><span>Tas ${s.bag}</span></div>
    <p id="stall" data-offer="${quote?.token ?? ''}" data-amount="${most}">Stok ${stock} dari ${capacity}${reserved ? ` · dipesan ${reserved}` : ''} · masih menerima ${room}.</p>
    ${active ? contract : ''}
    ${quote ? prices(quote) + button('refresh', 'Perbarui harga dan stok') : ''}
    ${quote ? '<div data-quoted>' + sales + '</div>' : sales}
    ${s.chest ? button('withdrawAll', `Ambil ${s.chest} singkong di rumah`) : ''}
    ${tradeReceipt(s)}${oilOffer(s)}${online ? board(s, tables) : ''}${back}`
  )
}

export function warungEntry(s: State) {
  const active = activeOrder(s, now())
  return button(
    'warung',
    icon('store') + 'Warung Bu Sari' + (active ? ` · sisa ${minutes(active.due)} menit` : ''),
  )
}

export function warungMessage(action: string, s: State) {
  if (action === 'buy') return 'Satu singkong masuk tas · Saldo ' + rupiah(s.balance)
  if (action === 'accept') return 'Pesanan diterima · Tempatnya sudah dicadangkan'
  if (action === 'release') return 'Pesanan dibatalkan tanpa denda'
  return `Terjual · Saldo ${rupiah(s.balance)}`
}
