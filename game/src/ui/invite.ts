import { address, type Entry, type State } from '../home/state.ts'
import { run } from './request.ts'

export function inviteForm(entry: Entry) {
  const form = `<form id="invite-form">
      <label for="invite-code">Kode undangan dari pengelola kampung</label>
      <input id="invite-code" required maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE-23456" />
      <button ${entry === 'invite' ? 'class="primary"' : ''}>Pakai undangan</button>
      <p role="status" class="status"></p>
    </form>`
  if (entry === 'invited') return ''
  if (entry === 'invite') return `<section class="devices" aria-label="Undangan">${form}</section>`
  return `<details class="devices"><summary>Punya undangan?</summary>${form}</details>`
}

export const invitedOnly = `<h1>Kampung undangan</h1>
  <p>Tejakula menerima warga lewat undangan. Kavlingmu sudah disiapkan oleh pengelola.</p>`

export const invitedPlot = (plot: number) =>
  `<div class="stats"><span>Undanganmu</span><strong id="invited-plot">${address(plot)}</strong></div>`

export function landTask(s: State, entry: Entry, full: boolean) {
  if (s.stage !== 'land') return
  if (entry === 'invite') return 'Masukkan kode undangan untuk membuka kavlingmu.'
  if (entry === 'invited') return 'Klaim kavling dari undanganmu.'
  if (full) return 'Kavling penuh. Periksa lagi ketersediaan di Tejakula.'
}

export function bindInvite(redeem: (code: string) => Promise<unknown>) {
  const form = document.querySelector<HTMLFormElement>('#invite-form')
  if (!form) return
  form.onsubmit = (e) => {
    e.preventDefault()
    void run(form.querySelector('button')!, async () => {
      await redeem(form.querySelector('input')!.value)
      location.reload()
      return 'Membuka kavlingmu…'
    })
  }
}
