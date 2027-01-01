import * as T from 'three'
import type { world } from './world.ts'
import type { Point } from '../home/walk.ts'
export function controls(
  canvas: HTMLCanvasElement,
  view: ReturnType<typeof world>,
  dispatch: (key: string, q?: Point) => void,
) {
  const controller = new AbortController(),
    options = { signal: controller.signal }
  const ray = new T.Raycaster(),
    ground = new T.Plane(new T.Vector3(0, 1, 0))
  function point(e: PointerEvent) {
    ray.setFromCamera(
      new T.Vector2((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight),
      view.cam.camera,
    )
    return ray.ray.intersectPlane(ground, new T.Vector3())
  }
  let down: Point | null = null
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      down = e.button === 0 && e.isPrimary ? point(e) : null
    },
    options,
  )
  canvas.addEventListener('pointercancel', () => (down = null), options)
  canvas.addEventListener(
    'pointerup',
    (e) => {
      const end = point(e)
      if (down && end) dispatch('target', end)
      down = null
    },
    options,
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.target instanceof HTMLSelectElement || document.querySelector('dialog[open]')) return
      const k = e.key.toLowerCase()
      if (['a', 'w', 's', 'd'].includes(k)) view.keys.add(k)
      if (e.repeat) return
      if (e.ctrlKey && k === 'z') {
        e.preventDefault()
        dispatch('undo')
      }
      if (k === 'r') dispatch('rotate')
      if (k === 'q' || k === 'e') dispatch(k)
    },
    options,
  )
  window.addEventListener('keyup', (e) => view.keys.delete(e.key.toLowerCase()), options)
  window.addEventListener('blur', () => view.keys.clear(), options)
  return () => controller.abort()
}
