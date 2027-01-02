let timer = 0
export function notify(text: string) {
  const el = document.querySelector<HTMLElement>('#notice')!
  el.hidden = false
  el.textContent = text
  clearTimeout(timer)
  timer = window.setTimeout(() => (el.hidden = true), 3600)
}
