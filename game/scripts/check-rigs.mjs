// Inspect real skinned vertices without a browser image decoder. Textures are
// loaded in the browser suite, here we only sample the skeletons and meshes.
import { NodeIO } from '@gltf-transform/core'
import { AnimationMixer, Box3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'

const io = new NodeIO()
const heights = []
for (const file of ['warga', 'male', 'kids']) {
  const path = 'public/' + file + '.glb'
  assert.ok(statSync(path).size < 512 * 1024, file + ' exceeds the isometric asset budget')
  const doc = await io.read(path)
  for (const texture of doc.getRoot().listTextures()) texture.dispose()
  const bytes = await io.writeBinary(doc)
  const { scene, animations } = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '')
  const mixer = new AnimationMixer(scene)
  assert.deepEqual(animations.map((a) => a.name).sort(), ['Idle', 'Walk'])
  let height = 0
  for (const clip of animations) {
    mixer.stopAllAction()
    mixer.clipAction(clip).play()
    assert.ok(clip.validate() && clip.duration > 0)
    for (let i = 0; i < 8; i++) {
      mixer.setTime((clip.duration * i) / 8)
      scene.updateMatrixWorld(true)
      const box = new Box3().setFromObject(scene, true)
      assert.ok(Math.abs(box.min.y) < 0.01, file + ' lost ground contact in ' + clip.name)
      height = Math.max(height, box.max.y)
    }
  }
  heights.push(height)
  console.log(file, 'Idle + Walk', height.toFixed(2), 'm')
}
assert.ok(heights[2] < Math.min(heights[0], heights[1]), 'child scale')
