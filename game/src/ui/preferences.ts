import './readability.css'

type Setting = {
  id: string
  label: string
  choices: Record<string, string>
  apply: (value: string) => void
}

function setting({ id, label, choices, apply }: Setting) {
  const key = 'wargaland.' + id
  let value = Object.keys(choices)[0]
  try {
    const saved = localStorage.getItem(key)
    if (saved && Object.hasOwn(choices, saved)) value = saved
  } catch {
    // Private browser sessions can deny access even for reads.
  }
  const update = () => apply(value)
  update()
  function mount(root: HTMLElement) {
    const row = document.createElement('label')
    row.className = 'avatar-choice'
    row.textContent = label
    const select = document.createElement('select')
    select.id = id
    for (const [option, text] of Object.entries(choices)) select.add(new Option(text, option))
    select.value = value
    select.onchange = () => {
      value = select.value
      update()
      try {
        localStorage.setItem(key, value)
      } catch {
        warn(root, select)
      }
    }
    row.appendChild(select)
    root.appendChild(row)
  }
  return { mount, update }
}
function warn(root: HTMLElement, select: HTMLSelectElement) {
  select.setAttribute('aria-describedby', 'settings-note')
  if (root.querySelector('#settings-note')) return
  const note = document.createElement('p')
  note.id = 'settings-note'
  note.role = 'status'
  note.textContent = 'Pengaturan berlaku sampai halaman dimuat ulang.'
  root.appendChild(note)
}

const media = window.matchMedia('(prefers-reduced-motion: reduce)')
const motion = setting({
  id: 'motion',
  label: 'Gerakan',
  choices: { system: 'Ikuti perangkat', reduce: 'Kurangi gerakan', full: 'Penuh' },
  apply(value) {
    const reduced = value === 'reduce' || (value === 'system' && media.matches)
    document.documentElement.toggleAttribute('data-reduce-motion', reduced)
  },
})
media.addEventListener('change', motion.update)
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) media.removeEventListener('change', motion.update)
})
const size = setting({
  id: 'text-size',
  label: 'Ukuran teks',
  choices: { normal: '100%', large: '125%', largest: '150%' },
  apply(value) {
    document.documentElement.dataset.text = value
  },
})
export function preferences(root: HTMLElement) {
  size.mount(root)
  motion.mount(root)
}
