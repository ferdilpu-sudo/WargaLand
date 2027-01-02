import { finishes } from '../home/decor.ts'
import type { State } from '../home/state.ts'
import { kit } from './kit.ts'

export function partyDeck(event: NonNullable<State['celebration']>) {
  const k = kit()
  const palette = finishes[event.style.finish]
  k.box(0x93b277, 0, -0.08, 0, 12, 0.15, 10)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++)
      k.box(palette.floor[(i + j) % 2], i - 1, 0.1, j + 0.32, 0.98, 0.2, 0.98)
  for (const x of [-1.38, 1.38]) {
    k.box(palette.wood, x, 1.15, 0, 0.16, 2.3, 0.16)
    k.box(palette.trim, x, 2.05, 0, 0.22, 0.1, 0.22)
    k.part('leaf', 0x468853, x, 1.12, -1.1, 1.7, 2.7, 1.6)
  }
  k.box(palette.wood, 0, 2.3, 0, 3, 0.15, 0.2)
  for (let i = -4; i <= 4; i++)
    k.part('roof', i % 2 ? 0xf86147 : 0xffcb42, i * 0.28, 2.11, 0.1, 0.25, 0.32, 0.09, Math.PI)
  k.box(0xb54f35, 0, 0.21, 0.82, 2.4, 0.02, 1.82)
  for (const x of [-1.1, 1.1]) k.box(0xffd583, x, 0.225, 0.82, 0.05, 0.01, 1.8)
  k.part('stem', 0xf9e8c9, 0, 0.27, 1.31, 0.74, 0.1, 0.58)
  const chips = event.dish === 'chips'
  for (let i = -2; i <= 2; i++)
    k.part('stem', chips ? 0xf9a51c : 0xffdf94, i * 0.095, 0.39, 1.31,
      chips ? 0.19 : 0.105, chips ? 0.04 : 0.24, 0.17, chips ? 0.95 : 0.25)
  for (const x of [-0.61, 0.61]) {
    k.part('stem', 0xfff8ed, x, 0.33, 1.31, 0.18, 0.22, 0.18)
    k.part('stem', 0x864224, x, 0.445, 1.31, 0.14, 0.01, 0.14)
  }
  return k.finish()
}
