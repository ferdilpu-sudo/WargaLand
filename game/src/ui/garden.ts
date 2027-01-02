import { now } from '../home/clock.ts'
import { canSavePattern, minutesLeft, status, statuses, type Status } from '../home/garden.ts'
import type { Bed, State } from '../home/state.ts'
import { button, icon } from './button.ts'
import './garden.css'

const actions = { empty: ['plant', 'Tanam'], dry: ['water', 'Siram'], ripe: ['harvest', 'Panen'] } as const

const count = (list: Status[], wanted: Status) => list.filter((s) => s === wanted).length

function summary(list: Status[]) {
  const parts = [
    [count(list, 'ripe'), 'siap dipanen'],
    [count(list, 'dry'), 'perlu air'],
    [count(list, 'growing'), 'tumbuh'],
    [count(list, 'empty'), 'kosong'],
  ] as const
  return parts
    .filter(([n]) => n)
    .map(([n, text]) => n + ' ' + text)
    .join(' · ')
}

function bedButton(bed: Bed, i: number, at: number) {
  const state = status(bed, at)
  const name = `<small>Petak ${i + 1}</small>`
  if (state === 'growing')
    return button('bed' + i, `${name}${minutesLeft(bed!, at)} mnt lagi`, 'growing', true)
  const [action, label] = actions[state]
  return button(action + i, name + label, state)
}

function patternControls(s: State) {
  if (!canSavePattern(s)) return '<p>Bertani tingkat 2 membuka pola tanam.</p>'
  const saved = s.plantingPattern
  const empty = saved?.filter((i) => !s.garden![i]).length ?? 0
  return (
    '<section id="pattern"><h2>Pola tanam</h2>' +
    (saved
      ? `<p>Petak tersimpan · ${saved.map((i) => i + 1).join(', ')}</p>` +
        button('plantPattern', `Tanam sesuai pola · ${empty} petak kosong`, '', !empty)
      : '') +
    button(
      'savePattern',
      saved ? 'Ganti pola dengan petak terisi' : 'Simpan pola petak terisi',
      '',
      !s.garden!.some(Boolean),
    ) +
    '</section>'
  )
}

export function gardenPanel(s: State) {
  const at = now()
  const list = statuses(s, at)
  const all = (['ripe', 'dry', 'empty'] as const)
    .filter((state) => count(list, state))
    .map((state, i) => {
      const [action, label] = actions[state]
      return button(action + 'All', `${label} semua · ${count(list, state)}`, i ? '' : 'primary')
    })
  return `<h1>Kebun singkong</h1><p>${summary(list)}. Tas ${s.bag} singkong.</p>
    <div class="beds" role="group" aria-label="Petak kebun">${s.garden!.map((bed, i) => bedButton(bed, i, at)).join('')}</div>
    ${all.join('')}${patternControls(s)}
    <p>Satu bibit menjadi satu singkong setelah 20 menit nyata dan satu kali siram. Tanaman matang menunggumu.</p>
    ${button('house', 'Kembali', 'link')}`
}

// The home screen offers the garden once the plan is chosen.
export function gardenEntry(s: State) {
  if (s.garden) return button('garden', icon('sprout') + 'Kebun · ' + summary(statuses(s, now())))
  return s.goal === 'kebun' ? button('till', icon('sprout') + 'Buka kebun percobaan · Rp0') : ''
}

export function gardenMessage(action: string, s: State) {
  if (action === 'savePattern') return 'Pola tanam tersimpan'
  if (action === 'till') return 'Kebun dibuka · Enam bibit siap ditanam'
  if (action === 'plant') return 'Bibit ditanam · Siram sekali'
  if (action === 'water') return 'Sudah disiram'
  return `Panen masuk tas · Isi tas ${s.bag}`
}
