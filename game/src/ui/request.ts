const message = (e: unknown) =>
  e instanceof Error && e.name === 'Refused' ? e.message : 'Koneksi terputus. Muat ulang untuk memeriksa.'

// Run one request at a time and show the outcome beside the control.
export function run(button: HTMLButtonElement, work: () => Promise<string>) {
  const status = button.parentElement!.querySelector('.status')!
  button.disabled = true
  status.textContent = 'Memproses…'
  return work()
    .then((text) => (status.textContent = text))
    .catch((e) => (status.textContent = message(e)))
    .finally(() => (button.disabled = false))
}
