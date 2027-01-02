import type { State } from '../home/state.ts'
import { house } from './house.ts'
import { kit } from './kit.ts'

// A private cutaway of the owner's room, independent of the village actors.
export function guestRoom(s: State) {
  const room = house(s, s.plan, true)
  room.rotation.y = 0
  room.position.set(0, 0, 0)
  const k = kit()
  k.box(0x297466, 0, 0.217, 0.82, 2.55, 0.02, 1.96)
  for (const edge of [-1, 1]) {
    for (const offset of [1.12, 1.19])
      k.box(0xf3d584, edge * offset, 0.23, 0.82, 0.035, 0.01, 1.93)
    for (let i = 0; i < 12; i++)
      k.box(0xffeaae, edge * 1.32, 0.218, i * 0.16 - 0.06, 0.1, 0.012, 0.05)
  }
  k.box(0x914627, 0, 0.3, 1.41, 1.2, 0.13, 0.52)
  for (const x of [-0.38, 0.38]) {
    k.part('stem', 0xfff0cb, x, 0.46, 1.4, 0.17, 0.2, 0.17)
    k.part('stem', 0x813717, x, 0.562, 1.4, 0.125, 0.01, 0.125)
  }
  room.add(k.finish())
  return room
}
