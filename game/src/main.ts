import { refreshConstruction } from './ui/construction.ts'
import { nextDue } from './home/kitchen.ts'
import { notify, savedMessage, stopped } from './ui/notice.ts'
import { bindPanel, listen } from './ui/bindings.ts'
import { actionFor, screenAfter } from './ui/actions.ts'
import { nextFixture, type Fixture } from './home/objects.ts'
import { gain } from './home/guide.ts'
import { journey } from './view/journey.ts'
import { walkButtons } from './ui/walk.ts'
import { presence } from './presence.ts'
import { placement } from './home/placement.ts'
import './ui/style.css'
import './ui/mobile.css'
import { world } from './view/world.ts'
import { moveCamera } from './view/keys.ts'
import { startClock } from './ui/clock.ts'
import { now } from './home/clock.ts'
import { homeWatch } from './home/watch.ts'
import { controls } from './view/input.ts'
import { panel, type Screen } from './ui/panel.ts'
import { change } from './ui/editor.ts'
import { api, Refused } from './client.ts'
import { start, type Command, type Entry } from './home/state.ts'
import { bounds, fit, issue, type Plan } from './home/plan.ts'
import { freePlot, previousPlot } from './home/plots.ts'
import type { Point } from './home/walk.ts'
const canvas = document.querySelector('canvas')!
const view = world(canvas, notify, leftHouse)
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
const watch = homeWatch()
const { go, tap, visit, retrace, perform, stepThrough } = journey(view, {
  now: () => ({ state, inside, busy: busy || !ready, screen }),
  pass: passDoor,
  open: openScreen,
  send,
  notify,
})
const history: Plan[] = []
function draw() {
  document.querySelector<HTMLButtonElement>('#plan-walk')!.hidden = !walkScreen()
  view.draw(state, inside, plot)
  view.signs.label(screen === 'house')
  panel(screen, state, draft, plot, occupied, api.online, inside, entry)
  bindPanel(view.previewBuild, state.goal, api)
}
function select(id: number) {
  plot = state.plot ?? freePlot(id, occupied) ?? 1
}
async function load(first = false) {
  if (busy) return
  busy = true
  try {
    const data = await (first ? api.start() : api.read(screen === 'warung'))
    ;({ state, occupied, entry = 'open' } = data)
    draft = state.plan
    select(plot)
    // Later loads only refresh data. They never move a player who is out in the village.
    if (!ready) {
      inside = state.spawn || state.stage === 'bed'
      if (inside && screen !== 'map') focusHouse()
    }
    ready = true
    draw()
  } catch (e) {
    ready = false
    stopped(e instanceof Refused ? e.message : 'Periksa jaringan lalu coba lagi.')
  } finally {
    busy = false
  }
}
async function send(command: Command, after?: Screen) {
  busy = true
  document.body.classList.add('busy')
  try {
    const next = await api.act(command, state.version)
    if (command.action === 'edit') history.push(state.plan)
    view.signs.gain(gain(state, next))
    state = next
    draft = next.plan
    if (command.action !== 'avatar') {
      screen = after ?? screenAfter(command.action, screen)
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
  tap(q)
}
function passDoor(id: 'enter' | 'exit') {
  inside = id === 'enter'
  screen = 'house'
  focusHouse()
  draw()
  stepThrough()
}
function leftHouse() {
  inside = false
  view.cam.leave()
  draw()
}
function focusHouse() {
  view.cam.focus((state.plan.turn * Math.PI) / 2 + 0.35, false, false, inside ? bounds(state.plan) : undefined)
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
  if (key.startsWith('route-')) return retrace(key)
  if (navigate(key)) return
  if (state.stage === 'land') return choose(key, value)
  if (state.stage === 'draft' && screen === 'house') return revise(key, value)
  press(key)
}
function press(key: string) {
  const action = actionFor(key, state, plot)
  if (action) perform(key, action)
}
function selectAvatar(index: number) {
  void send({ action: 'avatar', value: index === 1 ? 'male' : 'female' })
}
function choose(key: string, value: number) {
  if (key === 'claim') return void send({ action: key, value: plot })
  if (state.stage === 'land' && ['next', 'prev', 'plot'].includes(key)) {
    if (key === 'prev') plot = previousPlot(plot, occupied)
    else select(key === 'next' ? plot + 1 : value + 1)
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
  press(key)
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
listen(dispatch, view.portrait)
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
function agendaDue() {
  return screen !== 'live' && nextDue(state) <= now()
}
const stopClock = startClock((period) => {
  view.daylight(period)
  if (!ready || busy) return
  if (agendaDue()) return void load()
  api.sync?.()
  const news = watch(state, now())
  if (!news) return
  if (screen === 'agenda') refreshConstruction(state)
  if (news.grown) view.draw((state = { ...state }), inside, plot)
  if (news.ripened) notify('Ada singkong yang siap dipanen')
  if (['garden', 'warung', 'harjo', 'help', state.terrace && 'terrace'].includes(screen) || (news.grown && screen === 'house')) draw()
})
void load(true)
function navigate(key: string) {
  if (key === 'approach') {
    const goal = nextFixture(state)
    if (goal && screen === 'house') {
      focusHouse()
      go(goal)
    }
    return true
  }
  if (key === 'nearest') {
    if (!view.cam.isPortrait() && screen === 'house') tap()
    return true
  }
  const place = key.replace('go-', '')
  if (['chest', 'garden', 'warung', 'balai', 'harjo', 'terrace', 'help'].includes(place) || place !== key) {
    visit(place as Fixture)
    return true
  }
  if (['house', 'agenda', 'map', 'bag', 'review', 'needs', 'tour', 'live', 'stalls'].includes(key)) {
    openScreen(key as Screen)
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
  screen = key
  // Neighbours share the stock and the building sites.
  if (['warung', 'help', 'stalls'].includes(key)) void load()
  if (issue(draft)) draft = state.plan
  draw()
}
function steer(key: string) {
  if (key === 'west' || key === 'east' || key === 'halt') room.steer({ west: -1, east: 1, halt: 0 }[key])
  else navigate(key)
}
