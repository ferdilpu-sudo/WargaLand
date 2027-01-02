import { finishes, standard } from '../home/decor.ts'
import { bounds } from '../home/plan.ts'
import { complete, progress, projectAt } from '../home/terrace.ts'
import type { State } from '../home/state.ts'
import { terrace } from '../home/yard.ts'
import { kit, type Kit } from './kit.ts'
import { marker } from './site.ts'

// Floor, posts and roof appear as each task is finished. Stakes stay until everything is done.
export function deck(s: State, inside: boolean, at: number) {
  const k = kit()
  const style = s.terrace?.style ?? standard
  const palette = finishes[style.finish]
  const area = terrace(s.plan)
  const project = projectAt(s.plot)
  const done = [0, 1, 2].map(
    (i) => s.terrace!.done || (project && progress(project, at)[i].status === 'done'),
  )
  if (!s.terrace!.done && !(project && complete(project, at))) marker(k, area)
  const { cx, cz } = bounds(s.plan)
  const away = (x: number, z: number) => Math.hypot(x - cx, z - cz)
  const left = area.x - 6,
    back = area.z - 8
  if (done[1])
    [left + 0.1, left + area.w - 0.1]
      .flatMap((x) => [back + 0.1, back + area.d - 0.1].map((z) => ({ x, z })))
      .sort((a, b) => away(b.x, b.z) - away(a.x, a.z))
      .slice(0, 2)
      .forEach(({ x, z }) => {
        k.box(palette.wood, x, 1.15, z, 0.16, 2.3, 0.16)
        carve(k, x, z, style.motif, palette.trim)
      })
  for (let i = 0; i < area.w; i++)
    for (let j = 0; j < area.d; j++) {
      const x = left + i + 0.5,
        z = back + j + 0.5
      if (done[0]) k.box(palette.floor[(i + j) % 2], x, 0.08, z, 0.97, 0.14, 0.97)
      // The roof would hide the room, like the roof of the house.
      if (done[2] && !inside) k.box((i + j) % 2 ? 0xc9552b : 0xd9622f, x, 2.34, z, 1.04, 0.1, 1.04)
    }
  return k.finish()
}

function carve(k: Kit, x: number, z: number, motif: number, trim: number) {
  if (!motif) return
  for (const height of [0.38, 1.91]) {
    k.box(trim, x, height, z, 0.21, 0.07, 0.21)
    if (motif === 2) {
      for (const dy of [-0.1, 0.1]) k.box(trim, x, height + dy, z, 0.19, 0.04, 0.19)
    }
  }
  if (motif === 1) {
    for (const y of [0.92, 1.15, 1.38])
      for (const side of [-0.083, 0.083]) {
        k.box(trim, x, y, z + side, 0.1, 0.1, 0.016, Math.PI / 4)
        k.box(trim, x + side, y, z, 0.016, 0.1, 0.1, 0, 0, Math.PI / 4)
      }
  }
}
