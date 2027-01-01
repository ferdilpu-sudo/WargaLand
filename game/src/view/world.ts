import * as T from 'three'
import { actor } from './actor.ts'
import { atlas } from './atlas.ts'
import { cameraFor } from './camera.ts'
import { village, yard } from './village.ts'
import { house } from './house.ts'
import { dispose } from './kit.ts'
import { light } from './light.ts'
import { local, type Point } from '../home/walk.ts'
import { type State, start } from '../home/state.ts'

export function world(canvas: HTMLCanvasElement, notify: (msg: string) => void) {
  const { scene, cam, renderer, fog, release, localWorld } = setup(canvas)
  let state = start(),
    inside = false,
    far = false,
    ended = false
  let terrain: Awaited<ReturnType<typeof atlas>> | undefined,
    player: Awaited<ReturnType<typeof actor>> | undefined
  let lot = new T.Group(),
    selected = 1
  const keys = new Set<string>()
  loadAssets(
    localWorld,
    scene,
    () => ended,
    notify,
    (a) => {
      canvas.dataset.avatar = 'ready'
      player = a
      a.place(state.plan, inside && state.spawn)
    },
    (t) => {
      canvas.dataset.atlas = 'ready'
      terrain = t
      t.town.visible = far
      t.center(selected)
    },
  )
  function draw(s: State, interior: boolean, plot: number) {
    if (s === state && interior === inside && selected === plot) return
    selected = plot
    const reset = interior !== inside || s.spawn !== state.spawn || s.stage === 'draft'
    state = s
    inside = interior
    localWorld.surrounding.visible = !inside
    dispose(lot)
    lot = new T.Group()
    lot.add(house(s, s.plan, inside), yard(s.plan, s.stage === 'draft'))
    localWorld.add(lot)
    terrain?.center(plot)
    renderer.shadowMap.needsUpdate = true
    if (reset) player?.place(s.plan, inside && s.spawn)
  }
  function map(enabled: boolean) {
    far = enabled
    if (terrain) terrain.town.visible = far
    scene.fog = far ? null : fog
    cam.focus(far ? 0 : 0.55, far)
  }
  const click = (q: Point) => interact(q, state, inside, player, notify)
  const read = () => ({ state, inside, far })
  const stop = animate(() => player, read, keys, { renderer, scene, cam })
  function disposeWorld() {
    ended = true
    cleanup(stop, cam, release, scene, renderer)
  }
  return { draw, map, cam, keys, click, dispose: disposeWorld }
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
  player: () => Awaited<ReturnType<typeof actor>> | undefined,
  read: () => { state: State; inside: boolean; far: boolean },
  keys: Set<string>,
  { renderer, scene, cam }: Pick<ReturnType<typeof setup>, 'scene' | 'cam' | 'renderer'>,
) {
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false)
    cam.resize()
  }
  resize()
  window.addEventListener('resize', resize)
  let last = 0
  renderer.setAnimationLoop((now) => {
    if (now - last < 32) return
    const dt = Math.min(0.08, (now - last) / 1000)
    last = now
    const { state, inside, far } = read()
    if (!far) player()?.update(dt, state.plan, inside, keys)
    cam.orbit.update()
    renderer.render(scene, cam.camera)
  })
  return () => {
    renderer.setAnimationLoop(null)
    window.removeEventListener('resize', resize)
  }
}

function loadAssets(
  localWorld: T.Group,
  scene: T.Scene,
  ended: () => boolean,
  notify: (message: string) => void,
  onPlayer: (a: Awaited<ReturnType<typeof actor>>) => void,
  onTerrain: (a: Awaited<ReturnType<typeof atlas>>) => void,
) {
  actor()
    .then((a) => {
      if (ended()) return dispose(a.model)
      onPlayer(a)
      localWorld.add(a.model)
    })
    .catch(() => notify('Avatar belum termuat. Muat ulang untuk mencoba lagi.'))
  atlas()
    .then((t) => {
      if (ended()) return dispose(t.mesh)
      onTerrain(t)
      scene.add(t.mesh)
    })
    .catch(() => notify('Atlas tidak termuat. Muat ulang untuk mencoba lagi.'))
}

function setup(canvas: HTMLCanvasElement) {
  const scene = new T.Scene(),
    renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const gl = renderer.getContext()
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const software = ext && /swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  renderer.setPixelRatio(software ? 0.65 : Math.min(1.45, devicePixelRatio))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const release = light(scene, Boolean(software)),
    cam = cameraFor(canvas),
    fog = scene.fog
  const localWorld = village()
  scene.add(localWorld)
  return { scene, cam, renderer, fog, release, localWorld }
}

function interact(
  q: Point,
  state: State,
  inside: boolean,
  player: Awaited<ReturnType<typeof actor>> | undefined,
  notify: (msg: string) => void,
) {
  const r = local(state.plan, q)
  if (inside && r.z < 0 && Math.abs(r.x) < 2 && r.z > -2.6) return r.x > 0 ? 'chest' : 'bed'
  if (!player?.move(state.plan, q, inside)) notify('Pilih jalan kosong di dalam pagar.')
}
