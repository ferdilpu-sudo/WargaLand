import { fairWindow } from './fair.ts'
import { thank } from './harmony.ts'
import { labor } from './needs.ts'
import { check } from './plan.ts'
import type { State } from './state.ts'

export function volunteer(s: State, value: unknown, at: number) {
  const { start, open } = fairWindow(at)
  const input = value as { start?: unknown; task?: unknown } | null
  check(open && input?.start === start, 'Periksa jadwal kerja bakti.')
  const task = input.task
  check(task === 'sweep' || task === 'food', 'Pilih tugas di balai.')
  check(!s.community || s.community.start < start, 'Kamu sudah membantu pekan ini.')
  if (task === 'food') {
    check(s.chipBag, 'Perlu satu bungkus keripik di tas.')
    s.chipBag--
  } else labor(s, 'sweep', { mud: 5 }, at)
  const before = s.harmony ?? 0
  thank(s, null, at)
  s.community = { start, task, count: (s.community?.count ?? 0) + 1, points: (s.harmony ?? 0) - before }
}

let tally: { start: number; others: number } | undefined
export function setTally(latest?: typeof tally) {
  tally = latest
}

export function participants(start: number, joined: boolean) {
  return Number(joined) + (tally?.start === start ? tally.others : 0)
}
