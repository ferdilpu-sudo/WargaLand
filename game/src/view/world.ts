import { portrait } from './portrait.ts'
import { kiosk } from './kiosk.ts'
import { signposts } from './signposts.ts'
import { addNameplate } from './nameplate.ts'
import { bounds, type Plan } from '../home/plan.ts'
import { trail } from './trail.ts'
import { villageTour } from './tour.ts'
import * as T from 'three'
import { residents } from './residents.ts'
import { backdrop } from './backdrop.ts'
import { interact } from './interaction.ts'
import type { Fixture } from '../home/objects.ts'
import { mapLayer } from './mapLayer.ts'
import { cameraFor } from './camera.ts'
import { village, yard } from './village.ts'
import { house } from './house.ts'
import { dispose } from './kit.ts'
import { light } from './light.ts'
import { deck } from './deck.ts'
import { gardenBeds, keepsake, plannedSite } from './site.ts'
import { now, type Period } from '../home/clock.ts'
import { site, type Goal } from '../home/yard.ts'
import type { Point } from '../home/walk.ts'
import { type State, start } from '../home/state.ts'

function buildLot(s: State, inside: boolean, preview: boolean, world: T.Group) {
  const building = house(s, s.plan, inside, preview)
  addNameplate(building, s, inside, preview)
  const lot = new T.Group()
  lot.add(building, yard(s.plan, s.stage === 'draft'))
  const built = s.goal === 'kebun' ? s.garden : s.terrace
  if (s.homeStall) lot.add(kiosk(s))
  if (s.terrace) lot.add(deck(s, inside, now()))
  if (s.goal && !built && (preview || s.stage === 'home')) lot.add(plannedSite(s.plan, s.goal, preview))
  if (s.garden) lot.add(gardenBeds(s, now()))
  if (s.harjo?.gift) lot.add(keepsake(s))
  world.add(lot)
  return lot
}

export function world(canvas: HTMLCanvasElement, notify: (msg: string) => void, left: () => void) {
  const { scene, cam, renderer, fog, sunlight, localWorld } = setup(canvas)
  let state = start()
  let [inside, ended] = [false, false]
  const people = residents(canvas, notify, left)
  scene.add(people.group)
  const path = trail(people.group)
  const signs = signposts(cam.camera, people.player, () => ({ state, inside }))
  const region = mapLayer(scene, canvas, notify, () => ended)
  let [lot, selected] = [new T.Group(), 1]
  const keys = new Set<string>()
  function draw(s: State, interior: boolean, plot: number, previewBuild = false) {
    if (s === state && interior === inside && selected === plot) return
    path.clear()
    selected = plot
    const reset = interior !== inside || s.spawn !== state.spawn || s.stage === 'draft'
    state = s
    inside = interior
    localWorld.surrounding.visible = !inside
    dispose(lot)
    lot = buildLot(s, inside, previewBuild, localWorld)
    region.select(plot)
    renderer.shadowMap.needsUpdate = true
    void people.sync(s, inside, reset)
  }
  function map(far: boolean) {
    path.clear()
    region.show(far)
    people.group.visible = !far
    scene.fog = far ? null : fog
    cam.focus(far ? 0 : 0.55, far)
  }
  const preview = (q: Point) => path.show(people.player(), state.plan, q, inside)
  const click = (ready: (id: Fixture, sample?: number) => void, q?: Point | Fixture) =>
    interact(people.player(), state, inside, cam.camera, ready, notify, q)
  const loop = animate(people, region, keys, { renderer, scene, cam, localWorld }, signs.update)
  return {
    preview,
    portrait: (mode?: 'visit' | 'party') => portrait(renderer, state, mode),
    previewBuild(field: 'ridge' | 'paint' | 'goal', value: number | Goal) {
      draw({ ...state, [field]: value }, inside, selected, true)
      if (field === 'goal') faceSite(cam, state.plan, value as Goal)
      if (field === 'paint') cam.focus((state.plan.turn * Math.PI) / 2 + 0.18, false, true, bounds(state.plan))
    },
    // The cached backdrop redraws together with the shadows.
    daylight: (period: Period) => sunlight.mood(period, renderer.shadowMap),
    signs, path,
    tour: loop.tour,
    draw,
    map,
    cam,
    keys,
    click,
    player: people.player,
    dispose() {
      ended = true
      people.close()
      cleanup(loop.stop, cam, sunlight.dispose, scene, renderer)
    },
  }
}
// Look from the yard toward the house, so the walls never hide the area.
function faceSite(cam: ReturnType<typeof cameraFor>, plan: Plan, goal: Goal) {
  const { x, z, w, d } = site(plan, goal)
  const { cx, cz } = bounds(plan)
  const center = { cx: x + w / 2 - 6, cz: z + d / 2 - 8 }
  cam.focus(Math.atan2(center.cx - cx, center.cz - cz) + 0.35, false, false, center)
  cam.camera.zoom = 1.5
  cam.camera.updateProjectionMatrix()
}
function cleanup(
  stop: () => void,
  cam: ReturnType<typeof cameraFor>,
  release: () => void,
  scene: T.Scene,
  renderer: T.WebGLRenderer,
) {
  stop()
  cam.orbit.dispose()
  release()
  dispose(scene)
  renderer.dispose()
}
function animate(
  people: ReturnType<typeof residents>,
  region: ReturnType<typeof mapLayer>,
  keys: Set<string>,
  {
    renderer,
    scene,
    cam,
    localWorld,
  }: Pick<ReturnType<typeof setup>, 'renderer' | 'scene' | 'cam' | 'localWorld'>,
  moved: () => void,
) {
  const tour = villageTour(renderer)
  const nativeScale = renderer.getPixelRatio()
  let standard = nativeScale
  const cache = backdrop(renderer, scene, cam.camera, localWorld, people.group)
  function resize() {
    // Software-only fill budget. Keep DOM labels and portrait inspection sharp.
    standard =
      nativeScale < 1 ? Math.min(nativeScale, Math.sqrt(148000 / (innerWidth * innerHeight))) : nativeScale
    renderer.setSize(innerWidth, innerHeight, false)
    cam.resize()
    region.invalidate()
  }
  resize()
  window.addEventListener('resize', resize)
  let last = 0
  renderer.setAnimationLoop((now) => {
    if (now - last < 15) return
    if (tour.render(now)) {
      last = now
      return
    }
    const dt = Math.min(0.25, (now - last) / 1000)
    last = now
    const scale = cam.isPortrait() ? Math.max(1, standard) : standard
    if (renderer.getPixelRatio() !== scale) renderer.setPixelRatio(scale)
    cam.orbit.update()
    if (!region.render(renderer, cam.camera)) {
      if (cam.isPortrait() && keys.size) cam.focus(0.55)
      let remaining = dt,
        walking = false
      while (remaining > 0) {
        const step = Math.min(remaining, 0.05)
        walking = people.update(step, keys, cam.isPortrait() || cam.camera.zoom >= 1.7)
        remaining -= step
      }
      const player = people.player()
      if (player) cam.track(player.model.position, people.inside(), walking, dt)
      moved()
      cache.render()
    }
  })
  function stop() {
    tour.dispose()
    renderer.setAnimationLoop(null)
    cache.dispose()
    window.removeEventListener('resize', resize)
  }
  return { stop, tour }
}

function setup(canvas: HTMLCanvasElement) {
  const scene = new T.Scene(),
    renderer = new T.WebGLRenderer({ canvas, antialias: false })
  const gl = renderer.getContext()
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const software = ext && /swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  renderer.setPixelRatio(software ? 0.65 : Math.min(1.45, devicePixelRatio))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const sunlight = light(scene, Boolean(software)),
    cam = cameraFor(canvas),
    fog = scene.fog
  const localWorld = village()
  scene.add(localWorld)
  return { scene, cam, renderer, fog, sunlight, localWorld }
}
