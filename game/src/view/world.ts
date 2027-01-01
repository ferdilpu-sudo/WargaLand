import * as T from 'three'
import { residents } from './residents.ts'
import { backdrop } from './backdrop.ts'
import type { actor } from './actor.ts'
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
  const people = residents(canvas, notify)
  scene.add(people.group)
  const region = mapLayer(scene, canvas, notify, () => ended)
  let lot = new T.Group(),
    selected = 1
  const keys = new Set<string>()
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
    region.select(plot)
    renderer.shadowMap.needsUpdate = true
    void people.sync(s, inside, reset)
  }
  function map(enabled: boolean) {
    far = enabled
    region.show(far)
    people.group.visible = !far
    scene.fog = far ? null : fog
    cam.focus(far ? 0 : 0.55, far)
  }
  const click = (q: Point) => interact(q, state, inside, people.player(), notify)
  const stop = animate(people, () => far, keys, { renderer, scene, cam, localWorld })
  function disposeWorld() {
    ended = true
    people.close()
    cleanup(stop, cam, release, scene, renderer)
  }
  return { draw, map, cam, keys, click, player: people.player, dispose: disposeWorld }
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
  isMap: () => boolean,
  keys: Set<string>,
  {
    renderer,
    scene,
    cam,
    localWorld,
  }: Pick<ReturnType<typeof setup>, 'renderer' | 'scene' | 'cam' | 'localWorld'>,
) {
  const standard = renderer.getPixelRatio()
  const cache = backdrop(renderer, scene, cam.camera, localWorld, people.group)
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false)
    cam.resize()
  }
  resize()
  window.addEventListener('resize', resize)
  let last = 0
  renderer.setAnimationLoop((now) => {
    if (now - last < 32) return
    const dt = Math.min(0.25, (now - last) / 1000)
    last = now
    const scale = cam.isPortrait() ? Math.max(1, standard) : standard
    if (renderer.getPixelRatio() !== scale) renderer.setPixelRatio(scale)
    cam.orbit.update()
    if (isMap()) renderer.render(scene, cam.camera)
    else {
      if (cam.isPortrait() && keys.size) cam.focus(0.55)
      let remaining = dt
      while (remaining > 0) {
        const step = Math.min(remaining, 0.05)
        people.update(step, keys)
        remaining -= step
      }
      cache.render()
    }
  })
  return () => {
    renderer.setAnimationLoop(null)
    cache.dispose()
    window.removeEventListener('resize', resize)
  }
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

function mapLayer(
  scene: T.Scene,
  canvas: HTMLCanvasElement,
  notify: (message: string) => void,
  ended: () => boolean,
) {
  let terrain: Awaited<ReturnType<typeof atlas>> | undefined,
    loading = false,
    selected = 1,
    far = false
  async function loadMap() {
    if (terrain || loading) return
    loading = true
    try {
      const t = await atlas()
      if (ended()) return dispose(t.mesh)
      terrain = t
      terrain.mesh.visible = far
      t.center(selected)
      scene.add(t.mesh)
      canvas.dataset.atlas = 'ready'
    } catch {
      notify('Atlas tidak termuat. Buka kembali untuk mencoba lagi.')
    } finally {
      loading = false
    }
  }

  return {
    select(id: number) {
      selected = id
      terrain?.center(id)
    },
    show(value: boolean) {
      far = value
      if (terrain) terrain.mesh.visible = far
      else if (far) void loadMap()
    },
  }
}
