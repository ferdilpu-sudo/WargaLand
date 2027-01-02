const labels: Record<string, string> = {
  prev: 'Kavling sebelumnya',
  next: 'Kavling berikutnya',
  left: 'Geser rumah ke kiri',
  right: 'Geser rumah ke kanan',
  up: 'Geser rumah ke atas',
  down: 'Geser rumah ke bawah',
  undo: 'Urungkan perubahan',
}

// Capture at render time so a late save cannot steal focus from another control.
export function beforePanelUpdate(root: HTMLElement, changed: boolean) {
  const active = document.activeElement
  const inside = active instanceof HTMLElement && root.contains(active)
  const keyboard = active?.matches(':focus-visible')
  const friendsOpen = !changed && !!root.querySelector('#neighbours > details[open]')
  const navigation = keyboard && active?.closest('nav')
  const key = inside && !changed ? active.dataset.key : undefined
  const select = inside && !changed ? active.dataset.select : undefined

  return () => {
    restoreFriends(root, friendsOpen)
    for (const button of root.querySelectorAll<HTMLButtonElement>('button[data-key]')) {
      const label = labels[button.dataset.key!]
      if (label) {
        button.setAttribute('aria-label', label)
        button.title = label
      }
    }
    if (!keyboard) root.querySelector('[data-key="showConflict"]')?.scrollIntoView({ block: 'nearest' })
    if (!inside && !navigation) return
    const control = key
      ? root.querySelector<HTMLElement>(`button[data-key="${key}"]:enabled`)
      : select && root.querySelector<HTMLElement>(`select[data-select="${select}"]`)
    if (control) {
      control.focus({ preventScroll: true })
      if (keyboard) control.scrollIntoView({ block: 'nearest' })
    } else if (keyboard) {
      const heading = root.querySelector('h1')
      if (heading && heading.offsetHeight) {
        heading.tabIndex = -1
        heading.focus({ preventScroll: true })
      } else root.querySelector('button')?.focus()
    }
  }
}

function restoreFriends(root: HTMLElement, open: boolean) {
  if (open) root.querySelector('#neighbours > details')?.setAttribute('open', '')
}
