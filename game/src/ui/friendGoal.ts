import { friendStep, snackStep } from '../home/friendGoal.ts'
import { bestFriendThreshold, bond, friendThreshold } from '../home/harjo.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

const destinations = { harjo: 'Kunjungi Pak Harjo', balai: 'Bawa keripik ke balai', chest: 'Buka peti keripik' }

export function friendGoal(s: State) {
  const h = bond(s)
  const advanced = s.interest === 'bestFriend'
  const target = advanced ? bestFriendThreshold : friendThreshold
  const activity = advanced ? 'Kudapan kerja bakti' : 'Jamuan'
  const done = advanced ? h.snack === 'done' : h.hosted > 0
  const place = advanced ? snackStep(s).place : 'harjo'
  return `<section id="friend-goal">
    <p>Kedekatan ${Math.floor(h.closeness)} (target ${target}) · ${activity} ${done ? 'selesai' : 'belum selesai'}</p>
    <p data-guidance></p>
    ${s.job || !place ? '' : button('go-' + place, destinations[place])}</section>`
}

export function tickFriendGoal(s: State, at: number) {
  const tip = document.querySelector('#friend-goal [data-guidance]')
  if (!tip) return
  const story = s.interest === 'bestFriend' ? snackStep(s).tip : undefined
  const text = story ?? friendStep(s, at)
  if (tip.textContent !== text) tip.textContent = text
}
