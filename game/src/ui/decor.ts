import { describe, finishes, motifs, standard, unlocked } from '../home/decor.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

function choices(key: string, names: readonly string[], selected: number) {
  return names
    .map((name, i) => `<button data-key="decor-${key}${i}" aria-pressed="${selected === i}">${name}</button>`)
    .join('')
}

export function workshop(s: State) {
  if (!unlocked(s)) return '<p>Pertukangan tingkat 2 membuka modul dan ukiran teras.</p>'
  if (s.job) return '<p>Selesaikan tugasmu untuk mengubah teras.</p>'
  const style = s.terrace?.style ?? standard
  const saved = s.savedTerrace
  return `<section id="workshop">
    <h2>Modul teras</h2><p>Terpasang · ${describe(style)}</p>
    <p>Ketuk pilihan untuk langsung menerapkannya. Biaya Rp0.</p>
    <fieldset><legend>Warna lantai dan tiang</legend>${choices(
      'finish',
      finishes.map((f) => f.name),
      style.finish,
    )}</fieldset>
    <fieldset><legend>Ukiran tiang</legend>${choices('motif', motifs, style.motif)}</fieldset>
    <p>${saved ? 'Tersimpan · ' + describe(saved) : 'Belum ada modul tersimpan.'}</p>
    ${button('decor-save', saved ? 'Ganti modul tersimpan' : 'Simpan modul')}
    ${saved ? button('decor-restore', 'Pasang modul tersimpan') : ''}
  </section>`
}
