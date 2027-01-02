import { tickWeekly, weeklyClock } from './weekly.ts'
import { now } from '../home/clock.ts'
import { participants } from '../home/community.ts'
import { fairWindow } from '../home/fair.ts'
import { helpLimit } from '../home/harmony.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

export function communityCard(s: State, online: boolean, hall = false) {
  const last = s.community
  const task = last?.task === 'sweep' ? 'Menyapu' : 'Berbagi keripik'
  const memory = last ? `<p>Terakhir · ${task} · +${last.points} kerukunan. Total ikut ${last.count} kali.</p>` : ''
  const actions = hall ? `
    <p>Pilih satu tugas. Hingga 10 kerukunan, berbagi batas ${helpLimit} proyek per hari dengan bantuan teras.</p>
    ${s.job ? '<p>Selesaikan tugas bangunan dahulu.</p>' : ''}
    ${button('volunteer-sweep', 'Sapu balai · Kebersihan −5', '', !!s.job)}
    ${button('volunteer-food', 'Sumbang 1 bungkus keripik dari tas', '', !!s.job || !s.chipBag)}`
    : button('balai', 'Ikut di balai')
  return `<section id="community" data-last="${last?.start ?? 0}" data-online="${online}">
    <h3>Kerja bakti balai</h3>${hall ? weeklyClock(true) : ''}<p data-tally></p><div data-tasks>${actions}</div>
    ${memory}${online && hall ? button('refresh', 'Perbarui jumlah peserta') : ''}</section>`
}

export function tickCommunity() {
  const card = document.getElementById('community')
  if (!card) return
  const at = now()
  tickWeekly(card, at)
  const { start, open, next } = fairWindow(at)
  const joined = Number(card.dataset.last) === start
  const count = participants(start, joined)
  const stamp = `${start}-${open}-${count}`
  if (stamp === card.dataset.stamp) return
  card.dataset.stamp = stamp
  updateGoal(open, joined, next)
  const tasks = card.querySelector<HTMLElement>('[data-tasks]')!
  tasks.hidden = !open || joined
  for (const b of tasks.querySelectorAll<HTMLButtonElement>('[data-key^="volunteer-"]')) {
    const task = b.dataset.key!.split('-')[1]
    b.dataset.key = `volunteer-${task}-${start}`
  }
  const status = open ? (joined ? 'Kamu sudah membantu.' : 'Kerja bakti berlangsung.') : 'Kerja bakti sedang tutup.'
  const total = card.dataset.online === 'true' ? ` Peserta ${open ? 'saat ini' : 'terakhir'} · ${count} warga.` : ''
  card.querySelector('[data-tally]')!.textContent = status + total
}

export function volunteerGoal(s: State) {
  const tip = s.job ? 'Selesaikan tugas bangunan dahulu.' : s.chipBag ?
    'Sapu balai atau sumbangkan satu bungkus keripik.' : 'Kamu bisa menyapu balai tanpa membawa keripik.'
  return `<div id="volunteer-goal" data-tip="${tip}">
    <p>Ikut sekali per pekan. Pekannya boleh berjeda.</p>
    <p data-step></p>${s.job ? '' : button('go-balai', 'Ke balai untuk kerja bakti')}</div>`
}

function updateGoal(open: boolean, joined: boolean, next: number) {
  const goal = document.getElementById('volunteer-goal')
  if (!goal) return
  const available = open && !joined
  const action = goal.querySelector('button')
  if (action) action.hidden = !available
  const time = new Date(next * 1000).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
  const done = joined ? 'Bantuanmu sudah tercatat. ' : ''
  goal.querySelector('[data-step]')!.textContent = available ? goal.dataset.tip! :
    `${done}Kesempatan berikutnya · ${time} waktu perangkat.`
}
