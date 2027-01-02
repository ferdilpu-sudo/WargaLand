import { friendStep } from '../home/friendGoal.ts'
import { bond, friendThreshold } from '../home/harjo.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

export function friendGoal(s: State) {
  const h = bond(s)
  return `<section id="friend-goal">
    <p>Kedekatan ${Math.floor(h.closeness)} (target ${friendThreshold}) · Jamuan ${h.hosted ? 'selesai' : 'belum dilakukan'}</p>
    <p data-guidance></p>
    ${s.job ? '' : button('go-harjo', 'Kunjungi Pak Harjo')}</section>`
}

export function tickFriendGoal(s: State, at: number) {
  const tip = document.querySelector('#friend-goal [data-guidance]')
  if (!tip) return
  const text = friendStep(s, at)
  if (tip.textContent !== text) tip.textContent = text
}
