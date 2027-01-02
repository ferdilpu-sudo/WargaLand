import { hold } from './hold.ts'
import * as T from 'three'
import type { world } from './world.ts'
import type { Point } from '../home/walk.ts'
export function controls(
  canvas: HTMLCanvasElement,
  view: ReturnType<typeof world>,
  dispatch: (key: string, q?: Point) => void,
  canPreview: () => boolean,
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
  hold(canvas, controller.signal, {
    project: point,
    label(e) {
      const key = view.path.choosing() ? undefined : view.signs.hit(e.clientX, e.clientY)
      if (key) dispatch(key)
      return !!key
    },
    select: (q) => {
      if (!view.path.choosing()) dispatch('target', q)
      else if (canPreview()) view.preview(q)
    },
    preview: (q) =>
      !view.path.choosing() && canPreview() && !view.keys.size && !view.cam.isPortrait() && view.preview(q),
    release: () => view.path.commit(canPreview() ? view.player() : undefined),
    hide: () => {
      if (!view.path.choosing()) view.path.clear()
    },
  })
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement || document.querySelector('dialog[open]')) return
      const k = e.key.toLowerCase()
      if (['a', 'w', 's', 'd'].includes(k)) view.keys.add(k)
      if (e.repeat) return
      if (e.ctrlKey && k === 'z') {
        e.preventDefault()
        dispatch('undo')
      }
      if (k === 'f' && !view.path.choosing()) dispatch('nearest')
      if (k === 'r') dispatch('rotate')
      if (k === 'q' || k === 'e') dispatch(k)
    },
    options,
  )
  window.addEventListener('keyup', (e) => view.keys.delete(e.key.toLowerCase()), options)
  window.addEventListener('blur', () => view.keys.clear(), options)
  return () => controller.abort()
}
