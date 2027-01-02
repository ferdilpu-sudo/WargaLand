const key = 'wargaland.motion'
type Preference = 'system' | 'reduce' | 'full'
const media = window.matchMedia('(prefers-reduced-motion: reduce)')
function preference(value: string | null): Preference {
  return value === 'reduce' || value === 'full' ? value : 'system'
}
function read(): Preference {
  try {
    return preference(localStorage.getItem(key))
  } catch {
    return 'system'
  }
}
let selected = read()
function apply() {
  const reduced = selected === 'reduce' || (selected === 'system' && media.matches)
  document.documentElement.toggleAttribute('data-reduce-motion', reduced)
}
apply()
media.addEventListener('change', apply)
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) media.removeEventListener('change', apply)
})
export function motionControl(root: HTMLElement) {
  const label = document.createElement('label')
  label.className = 'avatar-choice'
  label.innerHTML =
    'Gerakan<select id="motion"><option value="system">Ikuti perangkat</option><option value="reduce">Kurangi gerakan</option><option value="full">Penuh</option></select>'
  const select = label.querySelector('select')!
  select.value = selected
  select.onchange = () => {
    selected = preference(select.value)
    apply()
    try {
      localStorage.setItem(key, selected)
    } catch {
      select.setAttribute('aria-describedby', 'motion-note')
      if (!root.querySelector('#motion-note')) {
        const note = document.createElement('p')
        note.id = 'motion-note'
        note.role = 'status'
        note.textContent = 'Pilihan gerakan berlaku sampai halaman dimuat ulang.'
        root.appendChild(note)
      }
    }
  }
  root.appendChild(label)
}
