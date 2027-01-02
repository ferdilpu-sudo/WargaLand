import * as T from 'three'
import type { Period } from '../home/clock.ts'

// Sun colour, sun strength, fill strength, sky and haze. Nights stay bright enough to read the yard.
const moods: Record<Period, [number, number, number, number, number]> = {
  pagi: [0xffdcaa, 1.85, 1.6, 0xdff0ea, 0xffeecb],
  siang: [0xffedce, 2.05, 1.73, 0xd8f0f0, 0xfff3ce],
  sore: [0xffb277, 1.8, 1.45, 0xf6d3b4, 0xffd9ae],
  malam: [0xa9bdf2, 0.95, 1.05, 0x4a6288, 0x5d749a],
}
export function light(scene: T.Scene, software: boolean) {
  const sun = new T.DirectionalLight(0xffedce, 2.05)
  sun.position.set(-9, 15, 7)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 19, bottom: -19, near: -20, far: 60 })
  sun.shadow.mapSize.setScalar(software ? 512 : innerWidth <= 720 ? 1024 : 2048)
  sun.shadow.normalBias = 0.034
  sun.shadow.bias = -0.0003
  const sky = new T.Color(0xd8f0f0),
    fog = new T.Fog(0xfff3ce, 51, 86),
    fill = new T.HemisphereLight(0xfffaff, 0xd6dfa8, 1.73)
  scene.background = sky
  scene.fog = fog
  scene.add(sun, fill)
  let current: Period | undefined
  function mood(period: Period, shadows: { needsUpdate: boolean }) {
    if (period === current) return
    current = period
    shadows.needsUpdate = true
    const [color, strength, ambient, above, haze] = moods[period]
    sun.color.setHex(color)
    sun.intensity = strength
    fill.intensity = ambient
    sky.setHex(above)
    fog.color.setHex(haze)
  }
  return { mood, dispose: () => sun.dispose() }
}
