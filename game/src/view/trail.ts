import * as T from 'three'
import { distance, type Point } from '../home/walk.ts'
import type { actor } from './actor.ts'
import type { Plan } from '../home/plan.ts'

type Walker = Awaited<ReturnType<typeof actor>>

// A single batch of outlined discs, drawn over the cached terrain.
function markers() {
  const material = new T.MeshBasicMaterial({ depthTest: false, depthWrite: false })
  const geometry = new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2)
  const mesh = new T.InstancedMesh(geometry, material, 2 * 24 * 34)
  mesh.frustumCulled = false
  mesh.renderOrder = 20
  mesh.visible = false
  const matrix = new T.Matrix4(),
    color = new T.Color()
  function disc(q: Point, size: number, tint: number) {
    mesh.setMatrixAt(mesh.count, matrix.makeScale(size, 1, size).setPosition(q.x, 0.22, q.z))
    mesh.setColorAt(mesh.count++, color.setHex(tint))
  }
  function draw(points: Point[]) {
    mesh.count = 0
    points.forEach((q, i) => {
      const last = i === points.length - 1
      disc(q, last ? 0.4 : 0.17, 0x10483c)
      disc(q, last ? 0.29 : 0.105, last ? 0xffb51e : 0xfff4c5)
    })
    mesh.visible = points.length > 0
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
  return { mesh, draw }
}
export function trail(group: T.Group) {
  const dots = markers()
  group.add(dots.mesh)
  const label = document.querySelector<HTMLOutputElement>('#route')!
  const toggle = document.querySelector<HTMLButtonElement>('#plan-walk')!
  const actions = document.querySelector<HTMLElement>('#route-actions')!
  const go = document.querySelector<HTMLButtonElement>('#go-walk')!
  const choosing = () => !actions.hidden
  function choose() {
    clear()
    label.value = 'Ketuk tanah untuk memilih tujuan'
    label.hidden = false
    actions.hidden = false
    toggle.setAttribute('aria-pressed', 'true')
  }
  let pending: Point[] = []
  let owner: Walker | undefined
  function show(player: Walker | undefined, p: Plan, q: Point, inside: boolean) {
    if (!player) return false
    owner = player
    pending = player.plan(p, q, inside)
    dots.draw(pending)
    const meters = pending.reduce(
      (sum, to, i) => sum + distance(pending[i - 1] ?? player.model.position, to),
      0,
    )
    go.disabled = !pending.length
    const hint = choosing() ? 'Ketuk Jalan untuk mulai' : 'Lepas untuk berjalan'
    label.value = pending.length
      ? meters.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' m · ' + hint
      : 'Pilih tujuan lain di jalan kosong'
    label.hidden = false
    return true
  }
  function clear() {
    go.disabled = true
    actions.hidden = true
    toggle.setAttribute('aria-pressed', 'false')
    label.hidden = true
    dots.mesh.visible = false
    owner = undefined
    pending = []
  }
  function commit(player?: Walker) {
    if (owner === player && pending.length) player?.follow(pending)
    clear()
  }
  return { show, clear, commit, choose, choosing }
}
