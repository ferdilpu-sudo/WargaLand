import './ui/style.css'
import './ui/mobile.css'
import { api } from './client.ts'
import { modelBytes } from './view/models.ts'

// Start the authenticated session while the browser downloads Three.js.
// main handles session and avatar errors, including retries after a failed preload.
void api
  .start()
  .then(({ state }) => modelBytes(state.avatar ?? 'female'))
  .catch(() => {})
void import('./main.ts').catch(() => {
  const message = document.querySelector('main')!
  message.textContent = 'Kampung gagal dimuat. Periksa jaringan lalu muat ulang.'
})
