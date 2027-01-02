import { resumeCard } from './resume.ts'
import { memoryBoard } from './memories.ts'
import { fairCard } from './fair.ts'
import { friendCard } from './calendar.ts'
import { album } from './album.ts'
import { construction } from './construction.ts'
import { skills } from './skills.ts'
import { kitchenTimer } from './countdown.ts'
import { advice, interests, milestones } from '../home/book.ts'
import { now } from '../home/clock.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

export function book(s: State, online = true) {
  if (!online) {
    const card = fairCard(s) + (s.stage === 'home' ? friendCard(s) : '')
    return card ? `<section id="book"><h2>Buku Warga</h2>${resumeCard(s)}${card}</section>` : ''
  }
  const site = construction(s)
  if (s.stage !== 'home') return site ? `<section id="book"><h2>Buku Warga</h2>${site}${skills(s)}</section>` : ''
  const goals = milestones(s)
  const active = s.interest && goals[s.interest]
  const choices = interests
    .filter((key) => key !== s.interest)
    .map((key) => {
      const { label, done } = goals[key]
      return button('focus-' + key, label + (done ? ' · Tercapai' : ''))
    })
  const due = s.kitchenOrder?.due
  const timer = due && due > now() ? kitchenTimer(due) : ''
  const summary = active
    ? `<strong>${active.label} · ${active.done ? 'Tercapai' : Math.min(active.count, active.target) + '/' + active.target}</strong>` +
      (active.done ? '' : '<p>' + advice(s, now()) + '</p>' + button('warung', 'Ke Warung Bu Sari')) +
      button('focus-clear', 'Lepas fokus', 'link')
    : '<p>Pilih satu tujuan usaha. Kamu bisa menggantinya tanpa kehilangan progres.</p>'
  return `<section id="book"><h2>Buku Warga</h2>${resumeCard(s)}${timer}${summary}${fairCard(s, true)}${memoryBoard(s)}
    <details><summary>${active ? 'Ganti' : 'Pilih'} tujuan usaha</summary>${choices.join('')}</details>${friendCard(s)}${site}${skills(s)}${album(s)}</section>`
}
