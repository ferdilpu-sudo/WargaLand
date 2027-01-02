import type { State } from '../home/state.ts'
import './devices.css'

export type Devices = {
  pair: () => Promise<{ code: string; seconds: number }>
  link: (code: string) => Promise<unknown>
  unlink: () => Promise<unknown>
}

export function devicesPanel(s: State, online: boolean) {
  if (!online || !s.plot) return ''
  return `<section class="devices" aria-label="Perangkat lain">
    <strong>Main di perangkat lain</strong>
    <p>Buat kode di sini, lalu masukkan di perangkat baru yang belum punya rumah. Jangan bagikan kodenya.</p>
    <output id="pair-code" aria-live="polite"></output>
    <button id="make-code">Buat kode</button>
    <button id="unlink" class="link">Putuskan perangkat lain</button>
    <p role="status" id="device-status"></p>
  </section>`
}

export function linkForm(online: boolean) {
  if (!online) return ''
  return `<details class="devices">
    <summary>Sudah punya rumah di perangkat lain?</summary>
    <form id="link-form">
      <label for="link-code">Kode dari Tas di perangkat lamamu</label>
      <input id="link-code" required maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE-23456" />
      <button>Lanjutkan rumahku</button>
      <p role="status" id="device-status"></p>
    </form>
  </details>`
}

const message = (e: unknown) =>
  e instanceof Error && e.name === 'Refused' ? e.message : 'Koneksi terputus. Muat ulang untuk memeriksa.'

// Run one request at a time and show the outcome beside the control.
function run(button: HTMLButtonElement, work: () => Promise<string>) {
  const status = button.parentElement!.querySelector('#device-status')!
  button.disabled = true
  status.textContent = 'Memproses…'
  return work()
    .then((text) => (status.textContent = text))
    .catch((e) => (status.textContent = message(e)))
    .finally(() => (button.disabled = false))
}

export function bindDevices(api: Devices) {
  const make = document.querySelector<HTMLButtonElement>('#make-code')
  const unlink = document.querySelector<HTMLButtonElement>('#unlink')
  const form = document.querySelector<HTMLFormElement>('#link-form')
  if (make && unlink) {
    const output = document.querySelector('#pair-code')!
    make.onclick = () =>
      void run(make, async () => {
        const { code, seconds } = await api.pair()
        output.textContent = code
        make.textContent = 'Buat kode baru'
        return `Berlaku ${seconds / 60} menit untuk satu perangkat.`
      })
    unlink.onclick = () => {
      if (!unlink.dataset.sure) {
        unlink.dataset.sure = 'yes'
        unlink.textContent = 'Ya, putuskan semua selain perangkat ini'
        return
      }
      void run(unlink, async () => {
        await api.unlink()
        output.textContent = ''
        delete unlink.dataset.sure
        unlink.textContent = 'Putuskan perangkat lain'
        return 'Hanya perangkat ini yang masih terhubung.'
      })
    }
  }
  if (form)
    form.onsubmit = (e) => {
      e.preventDefault()
      const code = form.querySelector('input')!.value
      void run(form.querySelector('button')!, async () => {
        await api.link(code)
        location.reload()
        return 'Membuka rumahmu…'
      })
    }
}
