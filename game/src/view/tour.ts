import * as T from 'three'
import { district, examples } from './district.ts'

export function villageTour(renderer: T.WebGLRenderer) {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 500)
  let model: ReturnType<typeof district> | undefined
  let start = 0
  const canvas = renderer.domElement
  function show(on: boolean) {
    if (on) {
      model ??= district()
      start = performance.now()
      canvas.dataset.houses = String(examples.length)
    } else delete canvas.dataset.houses
  }
  function render(now: number) {
    if (!canvas.dataset.houses || !model) return false
    const t = (now - start) / 1000
    const aspect = innerWidth / innerHeight
    const angle = aspect < 1 ? Math.PI / 2 + Math.sin(t * 0.22) * 0.32 : Math.sin(t * 0.22) * 0.63
    const closeness = (1 - Math.cos(t * 0.27)) / 2
    const overview = aspect < 1 ? Math.max(112, 178 * aspect) : Math.max(176, 108 * aspect)
    const w = overview * (1 - closeness * 0.69)
    const h = w / aspect
    const x = closeness * 44 * Math.sin(t * 0.42),
      z = closeness * 17 * Math.cos(t * 0.4)
    camera.position.set(x + 130 * Math.sin(angle), 132 + 20 * Math.cos(t * 0.23), z + 130 * Math.cos(angle))
    camera.lookAt(x, 0, z)
    Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
    camera.updateProjectionMatrix()
    renderer.render(model, camera)
    return true
  }
  function dispose() {
    model?.material.dispose()
    model?.geometry.dispose()
  }
  return { render, show, dispose }
}
