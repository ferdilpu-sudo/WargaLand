import { communityCard } from './community.ts'
import { snackAtHall } from './snack.ts'
import { mealOptions } from './meals.ts'
import { now } from '../home/clock.ts'
import { low, meters, needsOf, restTime, suggest, type Meter } from '../home/needs.ts'
import type { State } from '../home/state.ts'
import { button, icon } from './button.ts'
import { waiting } from './countdown.ts'
import './needs.css'

const about: Record<Meter, { name: string; weak: string; effect: string; help: string }> = {
  fed: { name: 'Kenyang', weak: 'lapar', effect: 'Kerja fisik memakai 2 energi ekstra.', help: 'Makan di balai' },
  energy: { name: 'Energi', weak: 'lelah', effect: 'Kerja fisik 15% lebih lama.', help: 'Duduk di bangku balai' },
  clean: { name: 'Kebersihan', weak: 'kotor', effect: 'Keakraban bertambah 20% lebih sedikit.', help: 'Cuci badan di balai' },
  mood: { name: 'Suasana hati', weak: 'jenuh', effect: 'Ganti pekerjaan atau mengobrol dulu.', help: 'Mengobrol di balai' },
}
const weak = (s: State) => meters.filter((m) => needsOf(s, now())[m] < suggest)

function row(s: State, meter: Meter) {
  const value = Math.round(needsOf(s, now())[meter])
  const { name, effect } = about[meter]
  const note = value < low ? effect : value < suggest ? 'Saatnya dipulihkan.' : ''
  return `<div class="meter ${value < low ? 'low' : ''}"><label for="need-${meter}">${name}</label><b>${value}</b>
    <meter id="need-${meter}" min="0" max="100" low="${low}" high="${suggest}" optimum="100" value="${value}"></meter>
    ${note ? `<small>${note}</small>` : ''}</div>`
}

export const restButton = (s: State) =>
  s.resting
    ? waiting('wake', 'Beristirahat', 'Bangun segar · Energi +50', s.resting)
    : button('rest', `Istirahat ${restTime} detik · Energi +50`)

export function needsPanel(s: State) {
  const food = s.chest + s.bag
  return `<h1>Kondisimu</h1>${meters.map((m) => row(s, m)).join('')}
    ${button('cook', food < 2 ? 'Masak · perlu dua singkong' : 'Masak dua singkong · Kenyang +45', '', food < 2)}
    ${mealOptions(s, 'cook', food < 2)}
    ${restButton(s)}
    ${button('wash', 'Mandi · Kebersihan +65')}
    ${weak(s).map((m) => button('aid-' + m, `${about[m].help} · gratis sampai ${suggest}`)).join('')}
    <p>Tindakan dilakukan di tempatnya, jadi kamu akan berjalan dulu.</p><p>Kondisi berhenti turun saat kamu diam atau keluar. Barang dan uangmu aman walau kondisi rendah.</p>
    ${button('house', 'Kembali', 'link')}`
}

// The volunteers at the hall help with every condition, free of charge.
export function balaiPanel(s: State, online = false) {
  const low = weak(s)
  return `<h1>Balai warga</h1><blockquote>${low.length ? '“Duduk dulu. Kamu kelihatan ' + low.map((m) => about[m].weak).join(' dan ') + '.”' : '“Kamu kelihatan segar. Mampir saja kalau capek.”'}</blockquote>
    ${low.map((m, i) => button('aid-' + m, `${about[m].help} · gratis`, i ? '' : 'primary')).join('')}
    ${snackAtHall(s)}${communityCard(s, online, true)}
    ${button('needs', 'Lihat kondisiku')}${button('house', 'Kembali', 'link')}`
}
export function needsEntry(s: State) {
  const list = weak(s)
  return button('needs', icon('heart') + 'Kondisi · ' + (list.map((m) => about[m].weak).join(', ') || 'baik'))
}
// Shown before the resident agrees to physical work.
export function workWarning(s: State) {
  const n = needsOf(s, now())
  const notes = (['fed', 'energy'] as const).filter((m) => n[m] < low).map((m) => about[m].effect)
  return notes.length ? `<p class="error">${notes.join(' ')}</p>` : ''
}
export function needsMessage(action: string, s: State) {
  const n = needsOf(s, now())
  if (action === 'rest') return 'Kamu berbaring di kasur'
  const meter = ({ cook: 'fed', wake: 'energy', wash: 'clean' } as Record<string, Meter>)[action]
  return meter ? `${about[meter].name} ${Math.round(n[meter])}` : 'Warga balai sudah membantu'
}
