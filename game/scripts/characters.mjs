import { addDistanceIndices } from './lod.mjs'
// Isometric derivatives only. Preserve the source rigs and all 30 clips in ASSETS.
import { NodeIO, Logger } from '@gltf-transform/core'
import { prune, simplify, resample, textureCompress, weld } from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.WARN))
await MeshoptSimplifier.ready
mkdirSync('public', { recursive: true })
for (const [file, source] of Object.entries({
  warga: 'Female/WargaLand_Female_30',
  male: 'Male/WargaLand_Male_30',
  kids: 'Kids/WargaLand_Kids_V3_30',
})) {
  const doc = await io.read('../ASSETS/' + source + '.glb')
  const root = doc.getRoot()
  for (const animation of root.listAnimations()) {
    const keep = ['Idle', 'Walk'].includes(animation.getName())
    for (const channel of animation.listChannels()) {
      if (!keep || channel.getTargetPath() === 'weights') channel.dispose()
    }
    const used = new Set(animation.listChannels().map((c) => c.getSampler()))
    for (const sampler of animation.listSamplers()) if (!used.has(sampler)) sampler.dispose()
    if (!keep) animation.dispose()
  }
  for (const mesh of root.listMeshes()) {
    if (/tongue|teeth/.test(mesh.getName())) {
      mesh.dispose()
      continue
    }
    mesh.setWeights([])
    for (const primitive of mesh.listPrimitives()) {
      for (const target of primitive.listTargets()) target.dispose()
      primitive.setAttribute('TANGENT', null)
    }
  }
  for (const node of root.listNodes()) node.setWeights([])
  for (const mat of root.listMaterials()) {
    mat.setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null)
    mat.setRoughnessFactor(0.85).setMetallicFactor(0)
  }
  await doc.transform(
    prune(),
    resample(),
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: file === 'kids' ? 0.13 : 0.23, error: 0.005 }),
    textureCompress({ encoder: sharp, resize: [512, 512], targetFormat: 'jpeg', quality: 88 }),
    prune(),
  )
  const triangles = root
    .listMeshes()
    .flatMap((m) => m.listPrimitives())
    .reduce((sum, p) => sum + p.getIndices().getCount() / 3, 0)
  console.log(file, triangles, 'triangles')
  addDistanceIndices(root)
  await io.write('public/' + file + '.glb', doc)
}
