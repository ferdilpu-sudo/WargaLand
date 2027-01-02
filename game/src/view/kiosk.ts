import { kioskX } from '../home/yard.ts'
import type { State } from '../home/state.ts'
import { kit } from './kit.ts'

export function kiosk(s: State) {
  const k = kit()
  const x = kioskX(s.plan)
  const tint = s.listing ? 0x008269 : 0x80574c
  for (const dx of [-1, 1]) for (const z of [6.35, 7.35]) k.box(0x784625, x + dx, 1.05, z, 0.11, 2.1, 0.11)
  k.box(0x995129, x, 0.48, 7.1, 2, 0.86, 0.58)
  k.box(0xffcb88, x, 0.95, 7.1, 2.3, 0.1, 0.82)
  for (let i = -3; i <= 3; i++) {
    const color = i % 2 ? tint : 0xfff0ca
    k.box(color, x + i * 0.36, 2.12, 6.9, 0.36, 0.12, 1.6)
    k.box(color, x + i * 0.36, 1.96, 7.66, 0.36, 0.24, 0.08)
  }
  if (s.listing) {
    for (const dx of [-0.66, -0.22, 0.22, 0.66]) {
      k.box(0xf9a721, x + dx, 1.22, 7.16, 0.33, 0.44, 0.15)
      k.box(0xfff0ca, x + dx, 1.22, 7.24, 0.23, 0.13, 0.02)
    }
  } else {
    for (let i = 0; i < 6; i++) k.box(tint, x, 1.09 + i * 0.17, 7.35, 1.94, 0.16, 0.07)
  }
  return k.finish()
}
