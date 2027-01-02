import { menu, type Meals } from '../home/menu.ts'
import { varied } from '../home/meals.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

export function mealOptions(s: State, kind: keyof Meals, disabled: boolean) {
  if (!varied(s)) return ''
  const heading = kind === 'cook' ? 'Variasi lauk' : 'Penyajian jamuan'
  const choices = Object.entries(menu[kind])
  const last = choices.find(([id]) => id === s.meals?.[kind])
  const options = choices.map(([id, name]) => button(kind + '-' + id, name, '', disabled)).join('')
  return `<section aria-label="${heading}"><b>${heading}</b>
    <p>Dua singkong per pilihan · Kenyang +45</p>${options}
    ${last ? `<p>Terakhir disajikan · ${last[1]}</p>` : ''}</section>`
}
