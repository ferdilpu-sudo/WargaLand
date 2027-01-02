import { agendaTools, bindAgendaTools } from './agendaTools.ts'
import { routeMap } from './routes.ts'
import { book } from './book.ts'
import { bindBoard, homeStalls } from './board.ts'
import { kitchenPanel, batchSummary } from './kitchen.ts'
import { schedulePanel, waterSummary } from './schedule.ts'
import { mountBusiness } from './business.ts'
import { bindSplit, receipt, rupiah, splitControls } from './harvest.ts'
import { finishControls } from './finish.ts'
import { roofControls } from './roof.ts'
import { goalControls } from './goal.ts'
import { button, icon } from './button.ts'
import { gardenEntry, gardenPanel } from './garden.ts'
import { helpEntry, helpPanel } from './help.ts'
import { bindTerrace, terraceEntry, terracePanel } from './terrace.ts'
import { harjoEntry, harjoPanel } from './harjo.ts'
import { balaiPanel, needsEntry, needsPanel } from './needs.ts'
import { startCountdown } from './countdown.ts'
import { warungEntry, warungPanel } from './warung.ts'
import { objectPanel, storage } from './objects.ts'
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
  Store,
  Heart,
  User,
  Users,
} from 'lucide'
import { address, price, type Entry, type State } from '../home/state.ts'
import { whereabouts } from '../home/harjo.ts'
import { hint } from '../home/guide.ts'
import { now } from '../home/clock.ts'
import './places.css'
import { conflictDialog } from './conflict.ts'
import { bounds, issue, type Plan } from '../home/plan.ts'
import { nextFixture, type Fixture } from '../home/objects.ts'
export type Screen = Fixture | 'house' | 'agenda' | 'map' | 'bag' | 'review' | 'needs' | 'tour' | 'live' | 'stalls'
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
// The world is the main way to play. This panel suggests one step and keeps a list of places.
let listed = false
function homePanel(s: State, online: boolean) {
  const next = hint(s, now())
  return `<h1>Rumahmu siap</h1><p>${next.text}</p>${button('go-' + next.place, next.label, 'primary')}${needsEntry(s)}${batchSummary(s)}${waterSummary(s)}
    ${online && s.homeStall ? button('stalls', 'Kelola lapak keripik · ' + (s.listing ? 'Buka' : 'Tutup')) : ''}
    <details class="places" ${listed ? 'open' : ''}><summary>Semua tempat</summary><p>Rencana berikutnya, ${s.goal}.</p>
    ${button('chest', icon('package') + 'Buka peti · ' + s.chest)}${terraceEntry(s)}${gardenEntry(s)}${warungEntry(s)}${harjoEntry()}
    ${online ? helpEntry(s) : ''}${button('interior', 'Lihat dalam / luar')}${button('return', 'Pulang ke kasur')}</details>`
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
      return homePanel(s, online)
    default:
      return project(s)
  }
}
// Screens that depend only on the resident.
const places: Partial<Record<Screen, (s: State, online: boolean) => string>> = {
  chest: storage,
  garden: gardenPanel,
  warung: warungPanel,
  needs: needsPanel,
  balai: balaiPanel,
  harjo: harjoPanel,
  terrace: terracePanel,
  help: helpPanel,
}
function contents(screen: Screen, s: State, p: Plan, id: number, occupied: number[], online: boolean, entry: Entry) {
  const place = places[screen]
  if (place) return place(s, online)
  switch (screen) {
    case 'bag':
      return storage(s) + receipt(s) + avatarChoice(s) + devicesPanel(s, online)
    case 'review':
      return review
    case 'agenda':
      return (
        (s.stage === 'home' ? agendaTools(s) + goalControls(s) : '<h1>Pulang</h1>') +
        book(s, online) + kitchenPanel(s, online) + schedulePanel(s, online) + agenda(s, occupied.length >= 30, entry) +
        button('house', s.stage === 'home' ? 'Kembali' : 'Lanjutkan', 'primary')
      )
    case 'stalls': return homeStalls(s)
    case 'live':
      return (
        '<p id="population">Menghubungkan…</p><small id="street-stalls"></small><small>Pak Harjo, baju jingga, di ' + whereabouts().place + '</small><div class="row">' +
        button('west', '←') +
        button('halt', 'Diam') +
        button('east', '→') +
        '</div>' +
        button('stalls', 'Lihat lapak') + button('house', 'Keluar', 'primary')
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
        button('house', 'Kembali ke kavling') + routeMap(s, online)
      )
    case 'house':
      return tutorial(s, p, id, occupied, online, entry)
    default:
      return objectPanel(screen as Parameters<typeof objectPanel>[0], s)
  }
}
function bindControls(root: HTMLElement, s: State, screen: Screen) {
  if (screen === 'agenda' && s.spawn) mountBusiness(root, s, rupiah)
  root.querySelector('.places')?.addEventListener('toggle', (e) => (listed = (e.target as HTMLDetailsElement).open))
  bindBoard(root)
  bindAgendaTools(root)
  bindSplit(root, s)
  bindTerrace(root, s)
}
export function panel(screen: Screen, s: State, p: Plan, id: number, occupied: number[], online = false, inside = false, entry: Entry = 'open') {
  if (screen !== 'house') listed = false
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
  bindControls(root, s, screen)
  startCountdown()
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
      Store,
      Heart,
      User,
      Users,
    },
  })
  finish()
}
