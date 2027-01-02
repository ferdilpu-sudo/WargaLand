import { bindSplit, receipt, rupiah, splitControls } from './harvest.ts'
import { finishControls } from './finish.ts'
import { roofControls } from './roof.ts'
import { goalControls } from './goal.ts'
import { devicesPanel, linkForm } from './devices.ts'
import { invitedOnly, invitedPlot, inviteForm } from './invite.ts'
import { corners, sides } from '../home/placement.ts'
import { agenda } from './agenda.ts'
import { compare } from './preview.ts'
import { beforePanelUpdate } from './focus.ts'
import { preferences } from './preferences.ts'
import {
  createIcons,
  House,
  Coins,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  MapPin,
  Sprout,
  Bed,
  Package,
  RotateCw,
  Eye,
  Scan,
  Backpack,
  BookOpen,
  Map,
  Undo2,
  Compass,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  Hammer,
  CloudCheck,
} from 'lucide'
import { address, price, type Entry, type State } from '../home/state.ts'
import { conflictDialog } from './conflict.ts'
import { bounds, issue, type Plan } from '../home/plan.ts'
import { nextFixture, type Fixture } from '../home/objects.ts'
export type Screen = Fixture | 'house' | 'agenda' | 'map' | 'bag' | 'review' | 'tour' | 'live'
export const icon = (name: string) => '<i data-lucide="' + name + '"></i>'
export function button(key: string, label: string, style = '', disabled = false) {
  return `<button class="${style}" data-key="${key}" ${disabled ? 'disabled' : ''}>${label}</button>`
}
function options(list: string[], selected: number, action: 'plot' | 'door' | 'frame') {
  return (
    `<select aria-label="${{ plot: 'Alamat', door: 'Posisi pintu', frame: 'Warna kusen' }[action]}" data-select="${action}">` +
    list
      .map(
        (s, i) =>
          `<option value="${i}" ${i === selected ? 'selected' : ''} ${s.endsWith('• terisi') ? 'disabled' : ''}>${s}</option>`,
      )
      .join('') +
    '</select>'
  )
}
function avatarChoice(s: State) {
  return `<div class="avatar-choice"><label for="avatar">Avatar</label>
    <select id="avatar" data-select="avatar">
      <option value="0">Perempuan</option>
      <option value="1" ${s.avatar === 'male' ? 'selected' : ''}>Laki-laki</option>
    </select>${button('inspect', 'Lihat')}</div>`
}
function land(s: State, id: number, occupied: number[], entry: Entry) {
  if (entry === 'invite') return invitedOnly
  const list = Array.from(
    { length: 30 },
    (_, i) => address(i + 1) + (occupied.includes(i + 1) ? ' • terisi' : ''),
  )
  if (occupied.length === 30)
    return (
      '<h1>Kampung penuh</h1><p>Belum ada kavling kosong di Tejakula.</p>' + button('refresh', 'Periksa lagi')
    )
  return `<h1>Pilih kavlingmu</h1>${avatarChoice(s)}
 <p>Pak Harjo menunjukkan contoh rumahmu. “Kalau agak mundur, depan sini masih muat buat jualan.”</p><p>Ketuk untuk berjalan. Tahan untuk melihat jalur.</p>
 ${entry === 'invited' ? invitedPlot(id) : `<div class="row">${button('prev', icon('chevron-left'))}${options(list, id - 1, 'plot')}${button('next', icon('chevron-right'))}</div>`}
 <div class="stats"><span>12 × 16 m</span><span>Rumah inti 4 × 5 m</span></div>${button('claim', 'Klaim kavling ' + icon('arrow-right'), 'primary')}`
}
function draft(p: Plan) {
  const error = issue(p)
  return `<h1>Atur rumah inti</h1><p>Ketuk tanah untuk menggeser. Halaman depan ${bounds(p).front} m · sisa 172 m².</p>
 <p>Jalan di bawah. Pilih posisi atau geser dengan panah.</p>
 ${compare(p)}
 ${button('rotate', icon('rotate-cw') + 'Putar')}
 <div class="row">${['left', 'up', 'down', 'right'].map((d) => button(d, icon('arrow-' + d))).join('')}${button('undo', icon('undo-2'))}</div>
 <div class="row">${options(['Pintu kiri', 'Pintu kanan'], p.door - 1, 'door')}${options(['Kusen hijau', 'Kusen kayu', 'Kusen biru'], p.frame, 'frame')}</div>
 ${error ? '<p role="alert" class="error">' + error + '</p>' + button('showConflict', 'Tunjukkan') + conflictDialog(p) : ''}
 ${button('review', 'Periksa biaya · Rp0', 'primary', !!error)}${button('skip', 'Lewati dan bangun otomatis · Rp0', 'link', !!error)}`
}
const review = `<h1>Periksa biaya</h1><p>Rumah 20 m², satu pintu, dua jendela, kasur dan peti. Tanpa tambahan. Denah dikunci saat disetujui.</p><div class="stats">Paket awal Rp0 · Saldo akhir Rp0</div>${button('confirm', 'Setujui & mulai', 'primary')}${button('house', 'Ubah denah', 'link')}`
function project(s: State) {
  const assist = button('assist', 'Selesaikan dengan bantuan gratis', 'link')
  if (s.stage === 'roof') return roofControls() + assist
  if (s.stage === 'finish') return finishControls(s.plot!) + assist
  const n = s.placed ?? 0
  const actions = {
    foundation: [
      'Tandai fondasi',
      `Patok ${n}/4 · Ketuk sudut ${corners[n].name} yang ditandai kuning.`,
      button('placeOne', 'Pasang satu patok', 'primary') + button('mark', 'Lengkapi patok'),
    ],
    structure: [
      'Pasang struktur',
      `Panel ${n}/4 · Ketuk garis kuning di sisi ${sides[n].name}.`,
      button('placeOne', 'Pasang satu panel', 'primary') + button('panel', 'Lengkapi panel'),
    ],
  }
  const [title, desc, controls] = actions[s.stage as keyof typeof actions]
  return `<h1>${title}</h1><p>${desc}</p><div class="row">${controls}</div>${assist}`
}
function harvest(s: State) {
  const n = s.bag
  return (
    `<h1>${n} singkong di tas</h1><p>Bu Sari membeli seharga ${rupiah(price)} per buah. Dua singkong cukup untuk satu jamuan Pak Harjo atau sekali memasak.</p>` +
    receipt(s) + splitControls(s) +
    button('sell', 'Jual semua · +' + rupiah(n * price), 'primary') +
    (n === 6 ? button('four', 'Jual empat · +' + rupiah(4 * price)) : '') +
    button('store', 'Simpan semua di peti') +
    button('feast', 'Sisihkan dua untuk jamuan', '', n < 2)
  )
}
function storage(s: State) {
  const can = s.stage === 'home'
  return (
    `<h1>Tas & peti</h1><p>Singkong dalam tas <b>${s.bag}</b> · Peti <b>${s.chest}</b> · Jamuan <b>${s.feast}</b></p>` +
    (can
      ? button('withdraw', 'Ambil satu dari peti', '', !s.chest) +
        button('deposit', 'Masukkan satu ke peti', '', !s.bag)
      : s.stage === 'choice'
        ? button('store', 'Simpan semua di peti', 'primary')
        : '<p>Selesaikan pengenalan untuk memindahkan barang.</p>') +
    button('house', 'Kembali', 'link')
  )
}
function tutorial(s: State, p: Plan, id: number, occupied: number[], online: boolean, entry: Entry) {
  switch (s.stage) {
    case 'land':
      return land(s, id, occupied, entry) + (online ? inviteForm(entry) : '') + linkForm(online)
    case 'draft':
      return draft(p)
    case 'bed':
      return (
        '<h1>Selamat datang!</h1><p>Ketuk kasur atau tekan F untuk memilih objek terdekat.</p>' +
        button('spawn', icon('bed') + 'Tetapkan titik pulang', 'primary')
      )
    case 'basket':
      return (
        '<h1>Panen pertama</h1><p>Ketuk keranjang di depan peti untuk mengambil hasil panen.</p>' +
        button('take', 'Ambil enam singkong', 'primary')
      )
    case 'choice':
      return harvest(s)
    case 'goal':
      return goalControls(s) + receipt(s)
    case 'home':
      return (
        '<h1>Rumahmu siap</h1><p>Titik pulang tersimpan. Rencana berikutnya, ' +
        s.goal +
        '. Patok kuning menandai tempatnya di halaman. Ketuk untuk berjalan.</p>' +
        button('chest', icon('package') + 'Buka peti · ' + s.chest, 'primary') +
        button('interior', 'Lihat dalam / luar') +
        button('return', 'Pulang ke kasur')
      )
    default:
      return project(s)
  }
}
function objectPanel(id: Exclude<Fixture, 'chest'>, s: State) {
  const back = button('house', 'Kembali', 'link')
  switch (id) {
    case 'bed':
      return (
        '<h1>Kasur</h1>' +
        (s.spawn
          ? '<p>Titik pulang aktif. Kamu akan kembali ke sisi kasur saat masuk lagi.</p>' +
            button('return', 'Pulang ke kasur', 'primary')
          : button('spawn', 'Tetapkan titik pulang', 'primary')) +
        back
      )
    case 'basket':
      return (
        '<h1>Keranjang panen</h1><p>Enam singkong siap dipindahkan ke tas.</p>' +
        button('take', 'Ambil enam singkong', 'primary') +
        back
      )
    case 'enter':
    case 'exit':
      return (
        '<h1>Pintu rumah</h1>' +
        button('pass', id === 'enter' ? 'Masuk rumah' : 'Keluar ke halaman', 'primary') +
        back
      )
    case 'gate':
      return (
        '<h1>Jembatan kavling</h1><p>' +
        address(s.plot!) +
        ' · Tejakula</p>' +
        button('map', 'Buka peta Bali', 'primary') +
        back
      )
  }
}
function contents(screen: Screen, s: State, p: Plan, id: number, occupied: number[], online: boolean, entry: Entry) {
  switch (screen) {
    case 'bag':
      return storage(s) + receipt(s) + avatarChoice(s) + devicesPanel(s, online)
    case 'chest':
      return storage(s)
    case 'review':
      return review
    case 'agenda':
      return (
        (s.stage === 'home' ? goalControls(s) : '<h1>Pulang</h1>') +
        agenda(s, occupied.length >= 30, entry) +
        button('house', s.stage === 'home' ? 'Kembali' : 'Lanjutkan', 'primary')
      )
    case 'live':
      return (
        '<p id="population">Menghubungkan…</p><div class="row">' +
        button('west', '←') +
        button('halt', 'Diam') +
        button('east', '→') +
        '</div>' +
        button('house', 'Keluar', 'primary')
      )
    case 'tour':
      return (
        '<h1>Tur Tejakula</h1><p>30 rumah contoh · 3 jalan</p>' + button('house', 'Akhiri tur', 'primary')
      )
    case 'map':
      return (
        '<h1>Tejakula</h1><p>Atlas Bali · pesisir utara. Gulir atau cubit untuk mengubah jarak pandang.</p><p>Elevasi BIG DEMNAS 1707-64 · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · ODbL</p>' +
        (s.spawn && online ? button('live', 'Jalan bersama · online', 'primary') : '') +
        button('tour', 'Tur 30 rumah', 'primary') +
        button('house', 'Kembali ke kavling')
      )
    case 'house':
      return tutorial(s, p, id, occupied, online, entry)
    default:
      return objectPanel(screen, s)
  }
}
export function panel(screen: Screen, s: State, p: Plan, id: number, occupied: number[], online = false, inside = false, entry: Entry = 'open') {
  document.body.classList.toggle('live', screen === 'live')
  document.body.classList.toggle('tour', screen === 'tour' || screen === 'live')
  const pin = document.querySelector<HTMLElement>('#pin')!
  pin.hidden = screen !== 'map'
  pin.innerHTML = icon('map-pin') + address(id)
  document.querySelector('#cash')!.textContent = rupiah(s.balance)
  const label = s.plot ? address(s.plot) : 'Pulang · 01'
  const root = document.querySelector('main')!
  const section = screen + '-' + s.stage
  const finish = beforePanelUpdate(root, root.dataset.section !== section)
  if (root.dataset.section !== section) root.scrollTop = 0
  root.dataset.section = section
  root.innerHTML =
    `<div class="tag">${icon('map-pin')}${label}<span>${issue(p) ? 'Belum disimpan' : icon('cloud-check') + ' Tersimpan'}</span></div>` +
    contents(screen, s, p, id, occupied, online, entry)
  const goal = nextFixture(s)
  if (screen === 'house' && goal) {
    const name = inside ? { bed: 'kasur', basket: 'keranjang', chest: 'peti' }[goal] : 'pintu masuk'
    root.querySelector(':scope > button')?.insertAdjacentHTML('beforebegin', button('approach', 'Dekati ' + name))
  }
  bindSplit(root, s)
  if (screen === 'bag') preferences(root)
  for (const el of document.querySelectorAll('nav button'))
    el.classList.toggle('active', el.getAttribute('data-key') === screen)
  createIcons({
    icons: {
      House,
      Coins,
      ArrowRight,
      ChevronLeft,
      ChevronRight,
      Check,
      MapPin,
      Sprout,
      Bed,
      Package,
      RotateCw,
      Eye,
      Scan,
      Backpack,
      BookOpen,
      Map,
      Undo2,
      Compass,
      ArrowUp,
      ArrowDown,
      ArrowLeft,
      Hammer,
      CloudCheck,
    },
  })
  finish()
}
