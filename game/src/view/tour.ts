import * as T from 'three'
import { district, examples } from './district.ts'

import { crowd } from './crowd.ts'
import type { Frame, Exterior } from '../home/street.ts'
export function villageTour(renderer: T.WebGLRenderer) {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 500)
  let model: ReturnType<typeof district> | undefined
  const walkers = crowd()
  function reset() {
    model?.remove(walkers.mesh)
    model?.material.dispose()
    model?.geometry.dispose()
    model = undefined
    walkers.mesh.count = 0
  }
  function live(homes: Exterior[]) {
    reset()
    model = district(homes)
    model.add(walkers.mesh)
    canvas.dataset.houses = String(homes.length)
  }
  let start = 0,
    budget = adaptiveScale(renderer)
  const canvas = renderer.domElement
  function show(on: boolean) {
    if (on) {
      model ??= district()
      start = performance.now()
      canvas.dataset.houses = String(examples.length)
    } else {
      reset()
      budget = adaptiveScale(renderer)
      delete canvas.dataset.houses
    }
  }
  function render(now: number) {
    if (!canvas.dataset.houses || !model) return false
    budget(now)
    const t = document.documentElement.hasAttribute('data-reduce-motion') ? 0 : (now - start) / 1000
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
    walkers.update(now)
    renderer.render(model, camera)
    return true
  }
  function dispose() {
    reset()
    walkers.dispose()
  }
  return { render, show, dispose, live, accept: (f: Frame, id: number) => walkers.accept(f, id) }
}

function adaptiveScale(renderer: T.WebGLRenderer) {
  let windowStart = 0,
    samples = 0,
    scale = 1,
    initial = 1
  return function budget(now: number) {
    if (!windowStart) {
      windowStart = now
      initial = scale = renderer.getPixelRatio()
    }
    samples++
    if (now - windowStart < 1500) return
    const rate = (samples * 1000) / (now - windowStart)
    // Lower fill cost under sustained pressure. Keep text at device resolution.
    if (rate < 40) scale = Math.max(initial * 0.75, scale * 0.9)
    else if (rate > 55) scale = Math.min(initial, scale * 1.05)
    if (renderer.getPixelRatio() !== scale) renderer.setPixelRatio(scale)
    samples = 0
    windowStart = now
  }
}
