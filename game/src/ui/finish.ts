import { address } from '../home/state.ts'
import { paints } from '../home/plan.ts'
import './finish.css'

const names = ['Krem', 'Mint', 'Persik']

export function finishControls(plot: number) {
  const options = names.map((name, i) =>
    `<button data-paint="${i}" aria-pressed="false"><span style="background:#${paints[i].toString(16)}"></span>${name}</button>`,
  )
  return `<h1>Sentuhan akhir</h1>
    <div class="row palette" role="group" aria-label="Warna dinding">${options.join('')}</div>
    <p class="plate">${address(plot)}</p>
    <button class="primary" id="apply-paint" disabled>Terapkan cat</button>`
}

export function bindBuild(preview: (field: 'ridge' | 'paint', value: number) => void) {
  const paint = document.querySelector<HTMLButtonElement>('#apply-paint')
  const install = paint ?? document.querySelector<HTMLButtonElement>('#install-roof')
  if (!install) return
  const choices = document.querySelectorAll<HTMLButtonElement>(paint ? 'button[data-paint]' : 'button[data-roof]')
  for (const button of choices) {
    button.onclick = () => {
      const value = Number(button.dataset.paint ?? button.dataset.roof)
      const field = paint ? 'paint' : 'ridge'
      preview(field, value)
      document.querySelector('main .tag span')!.textContent = 'Pratinjau'
      document.querySelector<HTMLElement>('#notice')!.hidden = true
      for (const option of choices) {
        option.setAttribute('aria-pressed', String(option === button))
        option.classList.toggle('active', option === button)
      }
      if (paint) paint.textContent = 'Terapkan cat ' + names[value]
      else document.querySelector('#roof-status')!.textContent = value
        ? 'Melintang · sejajar dinding depan (4 m).'
        : 'Memanjang · sejajar dinding samping (5 m).'
      install.dataset.key = field + value
      install.disabled = false
    }
  }
}
