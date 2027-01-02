import { outcomes, type Split } from '../home/harvest.ts'
import { price, type State } from '../home/state.ts'
import './harvest.css'

export const rupiah = (v: number) => 'Rp' + v.toLocaleString('id-ID')

function consequences(split: Split) {
  const { order, feasts, meals } = outcomes(split)
  const lines = []
  if (order) lines.push('Bu Sari tertarik memesan pasokan darimu.')
  if (feasts) lines.push(`Jamuan cukup untuk ${feasts} kali makan bersama Pak Harjo.`)
  if (meals) lines.push(`Simpanan panen cukup untuk ${meals} kali memasak.`)
  return lines
}

export function receipt(s: State) {
  if (!s.firstHarvest) return ''
  const { sold, stored, feast, income } = s.firstHarvest
  return `<section class="receipt" aria-label="Hasil panen pertama">
    <strong>Panen pertama · +${rupiah(income)}</strong>
    <p>Bu Sari membeli ${sold} · Disimpan ${stored} · Jamuan Pak Harjo ${feast}</p>
    ${consequences(s.firstHarvest).map((line) => `<p>${line}</p>`).join('')}
  </section>`
}

// Earlier partial sales and storage count toward the same basket, as on the server.
function after(s: State, { sold, stored, feast }: Split): Split {
  return {
    sold: sold + 6 - s.bag - s.chest - s.feast,
    stored: stored + s.chest,
    feast: feast + s.feast,
  }
}

function options(limit: number, step: number) {
  let html = ''
  for (let i = 0; i <= limit; i += step) html += `<option>${i}</option>`
  return html
}

export function splitControls(s: State) {
  return `<details class="split">
    <summary>Bagi singkong sendiri</summary>
    <label>Jual ke Bu Sari<select id="sale-count">${options(s.bag, 1)}</select></label>
    <label>Jamuan Pak Harjo<select id="feast-count">${options(s.bag, 2)}</select></label>
    <output aria-live="polite"></output>
    <button class="primary" data-key="split">Konfirmasi pembagian</button>
  </details>`
}

export function splitValue(total: number) {
  const sale = document.getElementById('sale-count')
  const meal = document.getElementById('feast-count')
  if (!(sale instanceof HTMLSelectElement && meal instanceof HTMLSelectElement)) throw Error('Buka pembagian panen.')
  const sell = Number(sale.value)
  const feast = Number(meal.value)
  return { sell, feast, store: total - sell - feast }
}

export function bindSplit(root: HTMLElement, s: State) {
  const form = root.querySelector<HTMLDetailsElement>('.split')
  if (!form) return
  const confirm = form.querySelector('button')!
  const output = form.querySelector('output')!
  const update = () => {
    const { sell, store, feast } = splitValue(s.bag)
    confirm.disabled = store < 0
    output.textContent =
      store < 0
        ? `Kurangi pembagian sebanyak ${-store} singkong.`
        : [
            `Sisa ke peti ${store} · Pendapatan +${rupiah(sell * price)} · Saldo akhir ${rupiah(s.balance + sell * price)}.`,
            ...consequences(after(s, { sold: sell, stored: store, feast })),
          ].join(' ')
  }
  form.onchange = update
  update()
}
