import * as T from 'three'
export function light(scene: T.Scene, software: boolean) {
  const sun = new T.DirectionalLight(0xffedce, 2.05)
  sun.position.set(-9, 15, 7)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, far: 60 })
  sun.shadow.mapSize.setScalar(software ? 512 : innerWidth <= 720 ? 1024 : 2048)
  sun.shadow.normalBias = 0.034
  sun.shadow.bias = -0.0003
  scene.background = new T.Color(0xd8f0f0)
  scene.fog = new T.Fog(0xfff3ce, 51, 86)
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xd6dfa8, 1.73))
  return () => sun.dispose()
}
