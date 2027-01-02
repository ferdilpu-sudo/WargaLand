type Guide = {
  active: () => boolean
  begin: () => void
  cancel: () => void
  commit: () => void
}

// The untimed alternative keeps a route visible while players move between controls.
export function walkButtons(guide: Guide) {
  const controller = new AbortController()
  const { signal } = controller
  const toggle = document.querySelector<HTMLButtonElement>('#plan-walk')!
  const cancel = document.querySelector<HTMLButtonElement>('#cancel-walk')!
  const go = document.querySelector<HTMLButtonElement>('#go-walk')!
  toggle.addEventListener('click', () => (guide.active() ? guide.cancel() : guide.begin()), { signal })
  cancel.addEventListener('click', guide.cancel, { signal })
  go.addEventListener('click', guide.commit, { signal })
  function dismiss() {
    if (guide.active()) guide.cancel()
  }
  document.addEventListener(
    'click',
    (event) => {
      if ((event.target as Element).closest('button[data-key]')) dismiss()
    },
    { capture: true, signal },
  )
  window.addEventListener(
    'keydown',
    (event) => {
      if (['escape', 'w', 'a', 's', 'd', 'q', 'e'].includes(event.key.toLowerCase())) dismiss()
    },
    { signal },
  )
  window.addEventListener('blur', dismiss, { signal })
  document.addEventListener('visibilitychange', dismiss, { signal })
  return () => controller.abort()
}
