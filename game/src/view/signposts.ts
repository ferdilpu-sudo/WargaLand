import * as T from 'three'
import { now } from '../home/clock.ts'
import { marks } from '../home/guide.ts'
import { targets, type Fixture } from '../home/objects.ts'
import type { State } from '../home/state.ts'
import { distance } from '../home/walk.ts'
import { markers, pop } from './markers.ts'

type Scene = () => { state: State; inside: boolean }

// Names above the places, and whether the player stands at one of them.
export function signposts(camera: T.Camera, player: () => { model: T.Object3D } | undefined, scene: Scene) {
  const labels = markers(camera)
  return {
    update: labels.update,
    hit: labels.hit,
    // Labels belong to the walking view only.
    label(on: boolean) {
      const { state, inside } = scene()
      labels.show(on ? marks(state, inside, now()) : [], targets(state, inside))
    },
    near(id: Fixture) {
      const { state, inside } = scene()
      const target = targets(state, inside).find((t) => t.id === id)
      const pos = player()?.model.position
      return !!pos && !!target && distance(pos, target.stand) < 0.6
    },
    gain(text: string) {
      const pos = player()?.model.position
      if (pos) pop(text, labels.project(new T.Vector3(pos.x, 2, pos.z)))
    },
  }
}
