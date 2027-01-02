import { friendList } from './friends.ts'
import { savingsAdvice } from './savings.ts'
import { isSkill } from '../home/skills.ts'
import { skillAdvice } from './skillGoal.ts'
import { friendGoal } from './friendGoal.ts'
import { volunteerGoal } from './community.ts'
import { resumeCard } from './resume.ts'
import { memoryBoard } from './memories.ts'
import { fairCard } from './fair.ts'
import { friendCard } from './calendar.ts'
import { album } from './album.ts'
import { construction } from './construction.ts'
import { skills } from './skills.ts'
import { kitchenTimer } from './countdown.ts'
import { advice, availableInterests, milestones } from '../home/book.ts'
import { now } from '../home/clock.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

export function book(s: State, online = true) {
  const site = online ? construction(s) : ''
  if (s.stage !== 'home') return site ? `<section id="book"><h2>Buku Warga</h2>${site}${skills(s)}</section>` : ''
  const due = s.kitchenOrder?.due
  const timer = online && due && due > now() ? kitchenTimer(due) : ''
  const extra = online ? site + skills(s) + album(s) + friendList(s) : ''
  return `<section id="book"><h2>Buku Warga</h2>${resumeCard(s)}${timer}${personalGoals(s, online)}
    ${fairCard(s, online)}${online ? memoryBoard(s) : ''}${friendCard(s)}${extra}</section>`
}

function suggestion(s: State) {
  if (isSkill(s.interest)) return skillAdvice(s, s.interest)
  if (s.interest === 'friend' || s.interest === 'bestFriend') return friendGoal(s)
  if (s.interest === 'volunteering') return volunteerGoal(s)
  if (s.interest === 'stories') {
    const tip = s.job ? 'Selesaikan tugas bangunan dahulu.' :
      s.bag ? 'Bagikan satu singkong di festival.' : 'Siapkan satu singkong di tas untuk festival.'
    return `<p id="story-tip" data-tip="${tip}"></p><button type="button" id="open-stories">Lihat kalender cerita</button>`
  }
  return '<p>' + advice(s, now()) + '</p>' + button('warung', 'Ke Warung Bu Sari')
}

function personalGoals(s: State, online: boolean) {
  const goals = milestones(s)
  const active = s.interest && goals[s.interest]
  const choices = availableInterests(s)
    .filter((key) => key !== s.interest && (online || !['stall', 'kitchen', 'customers', 'carpentry', 'exploration'].includes(key)))
    .map((key) => {
      const { label, done } = goals[key]
      return button('focus-' + key, label + (done ? ' · Tercapai' : ''))
    })
  const summary = active ? goalSummary(s, active, online) :
    '<p>Pilih satu tujuan pribadi. Kamu bisa menggantinya tanpa kehilangan progres.</p>'
  if (!choices.length) return summary
  return summary + `<details id="personal-goals"><summary>${active ? 'Ganti' : 'Pilih'} tujuan pribadi</summary>${choices.join('')}</details>`
}

function goalSummary(s: State, goal: ReturnType<typeof milestones>[NonNullable<State['interest']>], online: boolean) {
  const { label, count, target, done } = goal
  const savings = s.interest === 'savings'
  const progress = savings ? 'Menabung' : `${Math.min(count, target)}/${target}${isSkill(s.interest) ? ' XP' : ''}`
  const guide = savings ? savingsAdvice(s, target, online) : done ? '' : suggestion(s)
  return `<strong id="active-goal">${label} · ${done ? 'Tercapai' : progress}</strong>` +
    guide + button('focus-clear', 'Lepas fokus', 'link')
}
