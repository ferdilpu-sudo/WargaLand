import { tapGesture } from './tap.ts'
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
  const tap = tapGesture()
  window.addEventListener('pointerdown', tap.cancel, { ...options, capture: true })
  canvas.addEventListener('pointerdown', tap.begin, options)
  canvas.addEventListener('pointermove', tap.move, options)
  canvas.addEventListener('pointercancel', tap.cancel, options)
  canvas.addEventListener('lostpointercapture', tap.cancel, options)
  window.addEventListener('blur', tap.cancel, options)
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (!tap.finish(e)) return
      const end = point(e)
      if (end) dispatch('target', end)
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
