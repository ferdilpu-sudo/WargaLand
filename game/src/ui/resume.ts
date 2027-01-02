import { tickFriendGoal } from './friendGoal.ts'
import { now } from '../home/clock.ts'
import { homeSummary } from '../home/resume.ts'
import type { State } from '../home/state.ts'

let current: State | undefined

export function resumeCard(s: State) {
  current = s
  return '<section id="resume"><h3>Hari ini di Tejakula</h3><ul></ul><button class="primary"></button></section>'
}

export function tickResume() {
  const card = document.getElementById('resume')
  if (!card || !current) return
  const at = now()
  tickFriendGoal(current, at)
  const { lines, place, label } = homeSummary(current, at)
  const stamp = lines.join('|')
  if (card.dataset.stamp === stamp) return
  card.dataset.stamp = stamp
  card.querySelector('ul')!.replaceChildren(...lines.map(text => {
    const item = document.createElement('li')
    item.textContent = text
    return item
  }))
  const action = card.querySelector('button')!
  action.dataset.key = 'go-' + place
  action.textContent = label
}
