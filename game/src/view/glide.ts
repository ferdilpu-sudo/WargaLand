import * as T from 'three'
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js'

export const close = 1.45
type Center = { cx: number; cz: number }

// Glide after a walking player. Manual panning stays untouched while the player stands still.
export function glide(camera: T.OrthographicCamera, orbit: OrbitControls) {
  // The view centre on the road. Undefined inside the plot, where the whole yard is in view.
  let away: Center | undefined
  let zoomTo: number | undefined
  function locate(pos: { x: number; z: number }, inside: boolean) {
    const was = !!away
    const onRoad = !inside && pos.z > (was ? 7.5 : 8.7)
    away = onRoad ? { cx: pos.x, cz: pos.z - 2 } : undefined
    if (!inside && was !== onRoad) zoomTo = onRoad ? close : 1
  }
  function move(moving: boolean, dt: number) {
    if (!moving && zoomTo === undefined) return
    const { cx, cz } = away ?? { cx: 0, cz: 0 }
    const t = 1 - Math.exp(-4 * dt)
    const shift = new T.Vector3(cx - orbit.target.x, 0, cz - orbit.target.z).multiplyScalar(t)
    for (const v of [orbit.target, orbit.cursor, camera.position]) v.add(shift)
    if (zoomTo === undefined) return
    camera.zoom += (zoomTo - camera.zoom) * t
    camera.updateProjectionMatrix()
    if (Math.abs(zoomTo - camera.zoom) < 0.01 && shift.length() < 0.01) zoomTo = undefined
  }
  return {
    locate,
    move,
    center: () => away,
    stop: () => (zoomTo = undefined),
    // Ease from the room to the yard when the player walks out of the door.
    leave() {
      zoomTo = 1
      orbit.maxTargetRadius = 6
    },
  }
}
