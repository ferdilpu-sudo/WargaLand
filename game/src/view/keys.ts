import type { world } from './world.ts'

// Camera buttons and keys. Returns false when the key belongs to something else.
export function moveCamera(view: ReturnType<typeof world>, key: string, map: boolean) {
  if (key === 'inspect') {
    const model = view.player()?.model
    if (model) view.cam.inspect(model.position, model.rotation.y + 0.18)
  } else if (key === 'camera' || key === 'street')
    view.cam.focus(key === 'street' ? 0 : 0.55, map, key === 'street')
  else if (key === 'e' || key === 'q')
    view.cam.focus(view.cam.orbit.getAzimuthalAngle() + ((key === 'e' ? 1 : -1) * Math.PI) / 2, map)
  else return false
  return true
}
