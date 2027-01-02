import { destination } from '../home/explore.ts'
import { now } from '../home/clock.ts'
import { deed, placeOf } from '../home/guide.ts'
import { targets, type Fixture } from '../home/objects.ts'
import type { Command, State } from '../home/state.ts'
import type { Point } from '../home/walk.ts'
import type { world } from './world.ts'

type Scene = {
  now: () => { state: State; inside: boolean; busy: boolean; screen: string }
  pass: (id: 'enter' | 'exit') => void
  open: (id: Fixture | 'house' | 'needs') => void
  send: (command: Command, after?: 'house') => Promise<void>
  notify: (text: string) => void
}
const indoors = ['bed', 'chest', 'basket', 'exit']

// Everything happens at its own place. Walk there first, through the door when needed.
export function journey(view: ReturnType<typeof world>, scene: Scene) {
  // Wait for a pending save instead of losing the arrival.
  function settled(step: () => void) {
    if (scene.now().busy) setTimeout(() => settled(step), 100)
    else step()
  }
  function arrive(id: Fixture, sample?: number) {
    if (id === 'enter' || id === 'exit') return scene.pass(id)
    if (id === 'harjo' && !view.signs.near(id)) return scene.notify('Pak Harjo sudah pindah. Temui lagi di tempat barunya.')
    const result = deed(scene.now().state, id, sample, now())
    if (typeof result === 'string') return scene.notify(result)
    if (!result) {
      const { state } = scene.now()
      const site = destination(id, now())
      if (state.stage === 'home' && site && state.discoveries?.[site] === undefined)
        return void scene.send({ action: 'discover', value: site }, 'house').then(() => scene.open(id))
      return scene.open(id)
    }
    view.player()?.bend()
    scene.send(result, 'house')
  }
  function go(id: Fixture, done: () => void = () => arrive(id)) {
    const walk = () => view.click(() => settled(done), id)
    if (!indoors.includes(id) || scene.now().inside) return walk()
    view.click(
      () =>
        settled(() => {
          scene.pass('enter')
          walk()
        }),
      'enter',
    )
  }
  // Leave the current panel and walk. Arriving opens the next one.
  function visit(id: Fixture, done?: () => void) {
    if (scene.now().screen !== 'house') scene.open('house')
    go(id, done)
  }
  function perform(key: string, action: Command) {
    const { state, screen } = scene.now()
    const place = state.stage === 'home' ? placeOf(key) : undefined
    if (!place || view.signs.near(place)) return scene.send(action)
    visit(place, () => {
      // Opening a garden has no panel until the beds exist.
      if (action.action !== 'till') scene.open(screen === 'needs' ? screen : place)
      view.player()?.bend()
      scene.send(action)
    })
  }
  // Appear on the other side of the door.
  function stepThrough() {
    const { state, inside } = scene.now()
    const door = targets(state, inside).find((t) => t.id === (inside ? 'exit' : 'enter'))
    if (door) view.player()?.place(state.plan, inside, door.stand)
  }
  const tap = (q?: Point) => view.click((id, sample) => settled(() => arrive(id, sample)), q)
  return { go, tap, visit, perform, stepThrough }
}
