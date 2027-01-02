import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { whereabouts } from '../home/harjo.ts'
import { offset, type Frame } from '../home/street.ts'

// Aerial LOD: one instanced draw for all walkers. Swing legs in the vertex shader.
function silhouette() {
  const shapes: T.BufferGeometry[] = []
  function part(x: number, y: number, z: number, w: number, h: number, d: number, tone: number, leg = 0) {
    const g = new T.BoxGeometry(w, h, d).translate(x, y, z)
    const n = g.attributes.position.count
    g.setAttribute('role', new T.Float32BufferAttribute(new Float32Array(n).fill(tone), 1))
    g.setAttribute('leg', new T.Float32BufferAttribute(new Float32Array(n).fill(leg), 1))
    shapes.push(g)
  }
  part(0, 0.05, 0, 1.2, 0.04, 0.7, -1)
  part(0, 1.1, 0, 0.48, 0.8, 0.7, 0)
  part(0, 1.72, 0, 0.49, 0.49, 0.5, 1)
  for (const s of [-1, 1]) part(0, 0.4, s * 0.16, 0.27, 0.78, 0.24, 0, s)
  const g = mergeGeometries(shapes)
  shapes.forEach((s) => s.dispose())
  return g
}
export function crowd() {
  const geometry = silhouette()
  const motion = new T.InstancedBufferAttribute(new Float32Array(31 * 4), 4)
  geometry.setAttribute('motion', motion)
  const material = shader()
  const mesh = new T.InstancedMesh(geometry, material, 31)
  mesh.frustumCulled = false
  mesh.count = 0
  const color = new T.Color()
  mesh.setColorAt(0, color) // Compile the instanced shader even before the first snapshot.
  const last = new Map<number, number>()
  let received = 0
  function accept(frame: Frame, self: number) {
    mesh.count = frame.players.length + 1
    frame.players.forEach(([id, x, dir, male], i) => {
      const previous = last.get(id) ?? x
      motion.setXYZW(
        i,
        Math.abs(x - previous) > 1 ? x : previous,
        x,
        offset(id).z + 10 + (id % 3) * 0.82,
        dir,
      )
      mesh.setColorAt(
        i,
        color.setHex(id === self ? 0xffdb16 : male ? 0x4776b4 : 0x299a82, T.LinearSRGBColorSpace),
      )
      last.set(id, x)
    })
    // Pak Harjo follows the village clock, so every resident sees him at the same spot.
    const { x } = whereabouts()
    motion.setXYZW(frame.players.length, x, x, 13, 0)
    mesh.setColorAt(frame.players.length, color.setHex(0xe07a2c, T.LinearSRGBColorSpace))
    motion.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    received = performance.now()
  }
  return {
    mesh,
    accept,
    update(now: number) {
      material.uniforms.clock.value = now / 1000
      material.uniforms.mixTime.value = T.MathUtils.clamp((now - received) / 200, 0, 1)
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      mesh.dispose()
    },
  }
}

function shader() {
  return new T.ShaderMaterial({
    uniforms: { mixTime: { value: 0 }, clock: { value: 0 } },
    vertexShader: `
    attribute float role,leg;
    attribute vec4 motion;
    uniform float mixTime,clock;
    varying vec3 tint;
    void main(){
      vec3 p=position;
      float stepX=sin(clock*8.+motion.z)*motion.w*leg;
      p.x+=mix(motion.x,motion.y,mixTime)+stepX*.25;
      p.y+=abs(stepX)*.12;
      p.z+=motion.z;
      tint=role<0.?vec3(.47,.31,.2):role>0.?vec3(1.,.74,.52):instanceColor;
      tint*=.83+.17*normal.y;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: 'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}',
  })
}
