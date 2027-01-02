import * as T from 'three'

// Neighbours share the two adult models. Only the blue cloth in the texture takes the new colour.
export function dye(material: T.MeshLambertMaterial, shirt: number) {
  const tint = { value: new T.Color(shirt) }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.shirt = tint
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec3 shirt;\nvoid main() {')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float cloth = smoothstep(0.0, 0.01, diffuseColor.b - diffuseColor.r);
        diffuseColor.rgb = mix(diffuseColor.rgb, shirt * (0.7 + 4.0 * diffuseColor.g), cloth);`,
      )
  }
}

// Lean forward over the work, once or for as long as a task lasts.
export function bowing(model: T.Object3D) {
  model.rotation.order = 'YXZ'
  let left = 0,
    working = false
  const length = 0.9
  return {
    bend: () => (left = length),
    labour: (on: boolean) => (working = on),
    update(dt: number, moving: boolean) {
      left = moving ? 0 : Math.max(0, left - dt)
      if (working && !moving && !left) left = length
      const still = document.documentElement.hasAttribute('data-reduce-motion')
      model.rotation.x = still ? 0 : 0.55 * Math.sin((left / length) * Math.PI)
    },
  }
}
