import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { close, glide } from './glide.ts'

// A room is seen up close, a street from eye level, and the road from nearby.
const zoomFor = (room: boolean, street: boolean, away: boolean) => (room ? 2.25 : street ? 1.48 : away ? close : 1)
export function cameraFor(canvas: HTMLCanvasElement) {
  let portrait = false
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 3000)
  const orbit = new OrbitControls(camera, canvas)
  orbit.screenSpacePanning = false
  orbit.mouseButtons.RIGHT = T.MOUSE.ROTATE
  orbit.touches.TWO = T.TOUCH.DOLLY_PAN
  orbit.mouseButtons.LEFT = null
  orbit.touches.ONE = null
  orbit.minPolarAngle = 0.25
  orbit.maxPolarAngle = 1.38
  orbit.minZoom = 0.68
  orbit.maxZoom = 2.6
  let far = false
  const follow = glide(camera, orbit)
  function resize() {
    const w = innerWidth,
      h = innerHeight,
      mobile = w <= 720 && (w < 500 || h > 530)
    const view = portrait ? Math.max(3.9, (3.7 * h) / w) : far ? 1100 : Math.max(18, (23 * h) / w)
    const dw = (w / h) * view
    Object.assign(camera, { left: -dw / 2, right: dw / 2, top: view / 2, bottom: -view / 2 })
    camera.setViewOffset(w, h, mobile ? 0 : -Math.min(184, w * 0.16), mobile ? h * 0.121 : 0, w, h)
    camera.updateProjectionMatrix()
  }
  function focus(angle: number, overview = false, street = false, room?: { cx: number; cz: number }) {
    portrait = false
    far = overview
    const distance = far ? 1600 : 48
    const road = far ? undefined : follow.center()
    const { cx, cz } = room ?? road ?? { cx: 0, cz: 0 }
    follow.stop()
    orbit.target.set(cx, far ? 0 : 1, cz)
    orbit.enablePan = !overview
    orbit.cursor.copy(orbit.target)
    orbit.maxTargetRadius = room ? 2 : 6
    camera.position
      .set(Math.sin(angle), far ? 1.76 : street ? 0.31 : 0.92, Math.cos(angle))
      .normalize()
      .multiplyScalar(distance)
      .add(orbit.target)
    camera.zoom = zoomFor(!!room, street, !!road)
    resize()
    orbit.update()
  }
  focus(0.55)
  function inspect(point: T.Vector3, angle: number) {
    if (portrait) return focus(0.55)
    focus(angle, false, true, { cx: point.x, cz: point.z })
    portrait = true
    camera.zoom = 1
    resize()
    orbit.update()
  }
  function track(pos: { x: number; z: number }, inside: boolean, moving: boolean, dt: number) {
    follow.locate(pos, inside)
    if (!inside && !portrait && !far) follow.move(moving, dt)
  }
  return { camera, orbit, track, leave: follow.leave, focus, resize, inspect, isPortrait: () => portrait }
}
