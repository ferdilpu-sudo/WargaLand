import { ribbon } from './ribbon.ts'
import { lanterns } from './lanterns.ts'
import { plates } from '../home/plate.ts'
import * as T from 'three'
import { address, stages, type State } from '../home/state.ts'

// The plate belongs to the facade, so it follows the door and the house rotation.
export function addNameplate(building: T.Group, s: State, inside: boolean, preview: boolean) {
  if (inside || !s.plot || (s.stage !== 'finish' && stages.indexOf(s.stage) < stages.indexOf('bed'))) return
  if (s.stage === 'finish' && !preview) return
  if (s.contest?.visible) building.add(ribbon(s.plan.door - 1.5, s.contest.best))
  if (s.fair && s.fair.lantern !== 'off') building.add(lanterns(s.fair.lantern))
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#57321c'
  ctx.fillRect(0, 0, 512, 128)
  ctx.fillStyle = '#ffce78'
  ctx.fillRect(7, 7, 498, 114)
  const { color, path } = plates[s.harjo?.motif ?? 'plain']
  ctx.fillStyle = color
  ctx.fillRect(12, 12, 488, 104)
  if (path) {
    ctx.fillStyle = '#ffce78'
    const shape = new Path2D(path)
    ctx.fill(shape)
    ctx.save()
    ctx.translate(512, 0)
    ctx.scale(-1, 1)
    ctx.fill(shape)
    ctx.restore()
  }
  leaves(ctx, s)
  ctx.font = 'bold 74px Nunito, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff8dc'
  ctx.fillText(address(s.plot), 256, 89, path ? 310 : 438)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const plate = new T.Mesh(new T.PlaneGeometry(1.68, 0.42), new T.MeshBasicMaterial({ map }))
  plate.position.set(s.plan.door - 1.5, 2.46, 2.57)
  building.add(plate)
}

// A pair of cassava leaves on the upper rim, clear of the address and carved motifs.
function leaves(ctx: CanvasRenderingContext2D, s: State) {
  if (!s.festival?.visible) return
  ctx.fillStyle = '#ffd65c'
  for (const x of [160, 352]) {
    ctx.save()
    ctx.translate(x, 30)
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath()
      const angle = i * 0.65
      ctx.ellipse(12 * Math.sin(angle), -12 * Math.cos(angle), 3.5, 12, angle, 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.restore()
  }
}
