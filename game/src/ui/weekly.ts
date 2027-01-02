import { fairWindow } from '../home/fair.ts'

export function weeklyClock(hall = false) {
  const title = hall ? 'Jadwal kerja bakti' : 'Pasar malam, lomba halaman dan kerja bakti'
  return `<div class="weekly-clock" id="${hall ? 'hall-clock' : 'fair-clock'}">
    <span>${title}</span><b data-left></b><span data-window></span><span data-next></span>
    <small>Waktu perangkat</small></div>`
}

const date = (seconds: number) => new Date(seconds * 1000)
  .toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

export function weeklySchedule(at: number) {
  const { open, start, end, next } = fairWindow(at)
  const minutes = Math.ceil(((open ? end : next) - at) / 60)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor(minutes / 60) % 24
  const duration = [days && days + ' hari', hours && hours + ' jam', minutes % 60 && minutes % 60 + ' menit']
    .filter(Boolean).join(' ')
  const slot = open ? { start, end } : fairWindow(next)
  return {
    left: `${open ? 'Tutup' : 'Buka'} dalam ${duration} nyata`,
    range: `${date(slot.start)} – ${date(slot.end)}`,
    next: open ? 'Pekan berikutnya · ' + date(next) : '',
  }
}

export function tickWeekly(card: HTMLElement, at: number) {
  const clock = card.querySelector<HTMLElement>('.weekly-clock')
  if (!clock) return
  const minute = String(Math.floor(at / 60))
  if (clock.dataset.minute === minute) return
  clock.dataset.minute = minute
  const { left, range, next } = weeklySchedule(at)
  clock.querySelector('[data-left]')!.textContent = left
  clock.querySelector('[data-window]')!.textContent = range
  clock.querySelector('[data-next]')!.textContent = next
}
