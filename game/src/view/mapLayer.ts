import * as T from 'three'
import { atlas } from './atlas.ts'
import { dispose } from './kit.ts'

export function mapLayer(
  scene: T.Scene,
  canvas: HTMLCanvasElement,
  notify: (message: string) => void,
  ended: () => boolean,
) {
  const previous = new T.Matrix4(),
    projection = new T.Matrix4()
  let dirty = true
  let terrain: Awaited<ReturnType<typeof atlas>> | undefined,
    loading = false,
    selected = 1,
    far = false
  async function loadMap() {
    if (terrain || loading) return
    loading = true
    try {
      const t = await atlas()
      if (ended()) return dispose(t.mesh)
      terrain = t
      terrain.mesh.visible = far
      t.center(selected)
      scene.add(t.mesh)
      dirty = true
      canvas.dataset.atlas = 'ready'
    } catch {
      notify('Atlas tidak termuat. Buka kembali untuk mencoba lagi.')
    } finally {
      loading = false
    }
  }

  return {
    render(renderer: T.WebGLRenderer, camera: T.Camera) {
      if (!far) return false
      camera.updateMatrixWorld()
      if (dirty || !previous.equals(camera.matrixWorld) || !projection.equals(camera.projectionMatrix)) {
        renderer.render(scene, camera)
        previous.copy(camera.matrixWorld)
        projection.copy(camera.projectionMatrix)
        dirty = false
      }
      return true
    },
    invalidate() {
      dirty = true
    },
    select(id: number) {
      dirty = true
      selected = id
      terrain?.center(id)
    },
    show(value: boolean) {
      dirty = true
      far = value
      if (terrain) terrain.mesh.visible = far
      else if (far) void loadMap()
    },
  }
}
