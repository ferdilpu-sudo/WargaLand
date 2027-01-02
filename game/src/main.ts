import { notify, savedMessage, stopped } from './ui/notice.ts'
import { bindPanel } from './ui/bindings.ts'
import { actionFor, screenAfter } from './ui/actions.ts'
import { nextFixture, targets, type Fixture } from './home/objects.ts'
import { walkButtons } from './ui/walk.ts'
import { presence } from './presence.ts'
import { placement } from './home/placement.ts'
import './ui/style.css'
import './ui/mobile.css'
import { world } from './view/world.ts'
import { moveCamera } from './view/keys.ts'
import { startClock } from './ui/clock.ts'
import { now } from './home/clock.ts'
import { gardenWatch } from './home/garden.ts'
import { controls } from './view/input.ts'
import { panel, type Screen } from './ui/panel.ts'
import { change } from './ui/editor.ts'
import { api, Refused } from './client.ts'
import { start, type Command, type Entry } from './home/state.ts'
import { bounds, fit, issue, type Plan } from './home/plan.ts'
import type { Point } from './home/walk.ts'
const canvas = document.querySelector('canvas')!
const view = world(canvas, notify)
const room = presence(canvas, view.tour, view.keys, api.connect)
let state = start(),
  draft = state.plan,
  screen: Screen = 'house',
  occupied: number[] = [],
  entry: Entry = 'open',
  plot = 1
let busy = false,
  inside = false,
  ready = false
const watch = gardenWatch()
const history: Plan[] = []
function draw() {
  document.querySelector<HTMLButtonElement>('#plan-walk')!.hidden = !walkScreen()
  view.draw(state, inside, plot)
  panel(screen, state, draft, plot, occupied, api.online, inside, entry)
  bindPanel(view.previewBuild, state.goal, api)
}
function select(id: number) {
  const available = Array.from({ length: 30 }, (_, i) => 1 + ((id + 29 + i) % 30)).find(
    (n) => !occupied.includes(n),
  )
  plot = state.plot ?? available ?? 1
}
async function load(first = false) {
  if (busy) return
  busy = true
  try {
    const data = await (first ? api.start() : api.read())
    ;({ state, occupied, entry = 'open' } = data)
    draft = state.plan
    select(plot)
    inside = state.spawn || state.stage === 'bed'
    if (inside && screen !== 'map') focusHouse()
    ready = true
    draw()
  } catch (e) {
    ready = false
    stopped(e instanceof Refused ? e.message : 'Periksa jaringan lalu coba lagi.')
  } finally {
    busy = false
  }
}
async function send(command: Command) {
  busy = true
  document.body.classList.add('busy')
  try {
    const next = await api.act(command, state.version)
    if (command.action === 'edit') history.push(state.plan)
    state = next
    draft = next.plan
    if (command.action !== 'avatar') {
      screen = screenAfter(command.action, screen)
      if (view.cam.isPortrait()) view.cam.focus(0.55)
      if (state.stage === 'bed' || command.action === 'spawn') {
        inside = true
        focusHouse()
      }
    } else if (view.cam.isPortrait()) view.cam.focus(0.55)
    draw()
    notify(savedMessage(command.action, state))
  } catch (e) {
    notify(e instanceof Refused ? e.message : 'Memeriksa progres terakhir…')
    busy = false
    await load()
  } finally {
    document.body.classList.remove('busy')
    busy = false
  }
}
function edit(candidate: Plan) {
  const p = fit(candidate, true)
  draft = p
  if (issue(p)) {
    panel(screen, state, p, plot, occupied)
    view.draw({ ...state, plan: p }, false, plot)
    return
  }
  if ((Object.keys(state.plan) as (keyof Plan)[]).every((key) => p[key] === state.plan[key])) {
    draft = state.plan
    return draw()
  }
  void send({ action: 'edit', value: p })
}
function target(q: Point) {
  if (screen === 'map') return
  if (view.cam.isPortrait()) return view.cam.focus(0.55)
  if (state.stage === 'draft' && screen === 'house') {
    const { w, d } = bounds(draft)
    return edit({ ...draft, x: Math.round(q.x + 6 - w / 2), z: Math.round(q.z + 8 - d / 2) })
  }
  const match = screen === 'house' ? placement(state, q) : undefined
  if (match === null) return notify('Ketuk tanda kuning pada denah.')
  if (match) return void send({ action: match, value: state.placed ?? 0 })
  useObject(q)
}
function useObject(q?: Point | Fixture) {
  if (screen !== 'house' && !targets(state, inside).some((o) => o.id === screen)) return
  const { version } = state, previous = screen
  view.click((id: Fixture) => {
    if (!ready || busy || state.version !== version || screen !== previous) return
    screen = id
    draw()
    document.querySelector('main')!.scrollTop = 0
  }, q)
}
function passDoor() {
  const door = targets(state, inside).find((t) => t.id === screen)
  if (!door || !['enter', 'exit'].includes(door.id)) return
  inside = !inside
  screen = 'house'
  focusHouse()
  draw()
  const other = targets(state, inside).find((t) => t.id === (inside ? 'exit' : 'enter'))
  if (other) view.player()?.place(state.plan, inside, other.stand)
}
function focusHouse() {
  view.cam.focus(
    (state.plan.turn * Math.PI) / 2 + 0.35,
    false,
    false,
    inside ? bounds(state.plan) : undefined,
  )
}
function dispatch(key: string, q?: Point, value = 0) {
  if (key === 'reload') return location.reload()
  if (!ready || busy) return
  if (['tour', 'live'].includes(screen)) {
    steer(key)
    return
  }
  if (moveCamera(view, key, screen === 'map')) return
  if (q) return target(q)
  if (key === 'avatar') return selectAvatar(value)
  if (key === 'refresh') return void load()
  if (navigate(key)) return
  if (state.stage === 'land') return choose(key, value)
  if (state.stage === 'draft' && screen === 'house') return revise(key, value)
  const action = actionFor(key, state, plot)
  if (action) void send(action)
}
function selectAvatar(index: number) {
  void send({ action: 'avatar', value: index === 1 ? 'male' : 'female' })
}
function choose(key: string, value: number) {
  if (key === 'claim') return void send({ action: key, value: plot })
  if (state.stage === 'land' && ['next', 'prev', 'plot'].includes(key)) {
    if (key === 'prev') {
      do {
        plot = ((plot + 28) % 30) + 1
      } while (occupied.length < 30 && occupied.includes(plot))
    } else select(key === 'next' ? plot + 1 : value + 1)
    draw()
    return
  }
}
function revise(key: string, value: number) {
  if (key === 'showConflict') return document.querySelector<HTMLDialogElement>('#conflict')?.showModal()
  if (key === 'fit') {
    document.querySelector<HTMLDialogElement>('#conflict')?.close()
    return edit(fit(draft))
  }
  if (key === 'undo' && issue(draft)) {
    draft = state.plan
    return draw()
  }
  if (key === 'undo') {
    const prev = history.pop()
    if (prev) {
      draft = prev
      void send({ action: 'edit', value: prev }).then(() => history.pop())
    }
    return
  }
  const next = change(draft, key, value)
  if (next) return edit(next)
  const action = actionFor(key, state, plot)
  if (action) void send(action)
}
function canPreview() {
  return ready && !busy && walkScreen()
}
function walkScreen() {
  return screen === 'house' && !['draft', 'foundation', 'structure'].includes(state.stage)
}
const unbindWalk = walkButtons({
  active: view.path.choosing,
  cancel: view.path.clear,
  begin() {
    if (!canPreview() || view.keys.size) return
    if (view.cam.isPortrait()) view.cam.focus(0.55)
    view.player()?.follow([])
    view.path.choose()
  },
  commit: () => view.path.commit(canPreview() ? view.player() : undefined),
})
const stop = controls(canvas, view, dispatch, canPreview)
document.addEventListener('click', (e) => {
  const key = (e.target as Element).closest('button')?.dataset.key
  if (key) dispatch(key)
})
document.addEventListener('change', (e) => {
  const select = e.target as HTMLSelectElement
  if (select.dataset.select) dispatch(select.dataset.select, undefined, Number(select.value))
})
window.addEventListener('online', () => {
  if (screen !== 'live') void load()
})
window.addEventListener('pagehide', (e) => {
  if (!e.persisted) {
    room.stop()
    unbindWalk()
    stop()
    stopClock()
    view.dispose()
  }
})
const stopClock = startClock((period) => {
  view.daylight(period)
  // Plants ripen while the page is open.
  const news = ready && !busy && watch(state, now())
  if (!news) return
  if (news.grown) view.draw((state = { ...state }), inside, plot)
  if (news.ripened) notify('Ada singkong yang siap dipanen')
  if (screen === 'garden' || screen === 'warung' || (news.grown && screen === 'house')) draw()
})
void load(true)

function navigate(key: string) {
  if (key === 'approach') {
    const goal = nextFixture(state)
    if (goal && screen === 'house') {
      focusHouse()
      useObject(inside ? goal : 'enter')
    }
    return true
  }
  if (key === 'nearest') {
    if (!view.cam.isPortrait()) useObject()
    return true
  }
  if (key === 'pass') {
    passDoor()
    return true
  }
  if (['house', 'agenda', 'map', 'bag', 'review', 'chest', 'garden', 'warung', 'tour', 'live'].includes(key)) {
    openScreen(key as Screen)
    // Neighbours share the stock.
    if (key === 'warung') void load()
    return true
  }
  if (key === 'interior' || key === 'return') {
    screen = 'house'
    inside = key === 'return' || !inside
    focusHouse()
    if (key === 'return') view.draw(state, false, plot)
    draw()
    return true
  }
  return false
}
function openScreen(key: Screen) {
  view.player()?.follow([])
  if (screen === 'live') room.stop()
  view.tour.show(key === 'tour' || key === 'live')
  if (key === 'live') room.start()
  if (screen === 'map' || key === 'map') view.map(key === 'map')
  if (screen === 'map' && key !== 'map' && inside) focusHouse()
  screen = key as Screen
  if (issue(draft)) draft = state.plan
  draw()
}
function steer(key: string) {
  if (key === 'west' || key === 'east' || key === 'halt') room.steer({ west: -1, east: 1, halt: 0 }[key])
  else navigate(key)
}
