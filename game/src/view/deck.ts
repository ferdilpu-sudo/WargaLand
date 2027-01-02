import { bounds } from '../home/plan.ts'
import { complete, progress, projectAt } from '../home/terrace.ts'
import type { State } from '../home/state.ts'
import { terrace } from '../home/yard.ts'
import { kit } from './kit.ts'
import { marker } from './site.ts'

// Floor, posts and roof appear as each task is finished. Stakes stay until everything is done.
export function deck(s: State, inside: boolean, at: number) {
  const k = kit()
  const area = terrace(s.plan)
  const project = projectAt(s.plot)
  const done = [0, 1, 2].map((i) => s.terrace!.done || (project && progress(project, at)[i].status === 'done'))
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
      .forEach(({ x, z }) => k.box(0x824323, x, 1.15, z, 0.16, 2.3, 0.16))
  for (let i = 0; i < area.w; i++)
    for (let j = 0; j < area.d; j++) {
      const x = left + i + 0.5,
        z = back + j + 0.5
      if (done[0]) k.box((i + j) % 2 ? 0xd9935a : 0xe2a15f, x, 0.08, z, 0.97, 0.14, 0.97)
      // The roof would hide the room, like the roof of the house.
      if (done[2] && !inside) k.box((i + j) % 2 ? 0xc9552b : 0xd9622f, x, 2.34, z, 1.04, 0.1, 1.04)
    }
  return k.finish()
}
