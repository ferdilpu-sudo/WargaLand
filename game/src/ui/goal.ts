import type { State } from '../home/state.ts'
import { terrace, type Goal } from '../home/yard.ts'

const names: Record<Goal, string> = { teras: 'Teras', kebun: 'Kebun' }

function describe(s: State, goal: Goal) {
  if (goal === 'kebun')
    return 'Kebun 2 × 3 m memuat enam tanaman singkong untuk dimasak atau dijual. Halaman masih muat untuk teras.'
  const place = terrace(s.plan).front ? 'di depan pintu' : 'di sisi rumah'
  return `Teras 2 × 3 m ${place} untuk menjamu Pak Harjo dan tetangga. Halaman masih muat untuk kebun.`
}

export function goalControls(s: State) {
  const choice = (goal: Goal) =>
    `<button data-goal="${goal}" data-about="${describe(s, goal)}" aria-pressed="false">${names[goal]}</button>`
  return `<h1>Rencana berikutnya</h1>
    <p>${s.goal ? `Sekarang memilih ${s.goal}.` : 'Apa yang ingin kamu bangun dulu?'}</p>
    <div class="row" role="group" aria-label="Pratinjau rencana">${choice('teras')}${choice('kebun')}</div>
    <p role="status" id="goal-status">Pilih satu untuk melihat letaknya di halaman.</p>
    <button class="primary" id="choose-goal" disabled>Pilih rencana</button>`
}

export function bindGoal(preview: (goal: Goal) => void, current: Goal | null) {
  const confirm = document.querySelector<HTMLButtonElement>('#choose-goal')
  if (!confirm) return
  const choices = document.querySelectorAll<HTMLButtonElement>('button[data-goal]')
  for (const button of choices) {
    button.onclick = () => {
      const goal = button.dataset.goal as Goal
      preview(goal)
      document.querySelector('main .tag span')!.textContent = 'Pratinjau'
      document.querySelector<HTMLElement>('#notice')!.hidden = true
      for (const option of choices) {
        option.setAttribute('aria-pressed', String(option === button))
        option.classList.toggle('active', option === button)
      }
      document.querySelector('#goal-status')!.textContent = button.dataset.about!
      confirm.dataset.key = goal
      confirm.disabled = goal === current
      confirm.textContent = goal === current ? names[goal] + ' sudah dipilih' : 'Pilih ' + goal
    }
  }
}
