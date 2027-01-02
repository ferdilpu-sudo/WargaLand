import { partyDeck } from './party.ts'
import { guests } from '../home/celebration.ts'
import { guestRoom } from './guest.ts'
import * as T from 'three'
import { bond, friendship } from '../home/harjo.ts'
import type { State } from '../home/state.ts'
import { character } from './actor.ts'
import { house } from './house.ts'
import { dispose, kit } from './kit.ts'
import { addNameplate } from './nameplate.ts'

function backdrop(s: State) {
  const facade = house(s, s.plan, false)
  addNameplate(facade, s, false, false)
  facade.rotation.y = 0
  facade.position.set(1.5 - s.plan.door, 0, -2.55)
  const k = kit()
  k.box(0x97bf73, 0, -0.07, 0, 12, 0.12, 6)
  k.box(0xc49264, 0, 0.03, 0.9, 2.3, 0.08, 1.1)
  for (const side of [-1, 1]) {
    const x = side * 1.27
    k.part('stem', 0xb75635, x, 0.24, 0.94, 0.55, 0.48, 0.55)
    k.part('stem', 0xf49f57, x, 0.46, 0.94, 0.6, 0.09, 0.6)
    for (let i = -2; i <= 2; i++) {
      k.part('leaf', i % 2 ? 0x35784b : 0x60953a, x + i * 0.1, 0.72, 0.94 + 0.07 * (i % 2),
        0.23, 0.85, 0.2, -i * 0.55)
      k.part('fruit', 0xffc346, x + i * 0.1, 0.94 - Math.abs(i) * 0.07, 1.08, 0.11, 0.1, 0.12)
    }
    k.part('stem', 0x76523d, side * 0.42, 0.075, 0.94, 0.69, 0.008, 0.37)
  }
  const group = k.finish()
  group.add(facade)
  return group
}

type Mode = 'visit' | 'party'
function setup(s: State, mode?: Mode) {
  if (mode === 'party') {
    const event = s.celebration
    if (!event) throw Error('Syukuran')
    return { setting: partyDeck(event), caption: 'Syukuran · ' + guests[event.guest], avatar: event.avatar, npc: event.guest }
  }
  if (friendship(bond(s)) !== 'Sahabat') throw Error('Sahabat')
  const setting = mode === 'visit' ? guestRoom(s) : backdrop(s)
  return { setting, caption: 'Sahabat · Pak Harjo', avatar: s.avatar ?? 'female', npc: 'harjo' } as const
}

// Render a keepsake without moving live actors or capturing any interface or other players.
export async function portrait(renderer: T.WebGLRenderer, s: State, mode?: Mode) {
  const { setting, caption, avatar, npc } = setup(s, mode)
  const scene = new T.Scene()
  scene.background = new T.Color(0xffe2ad)
  const key = new T.DirectionalLight(0xffead1, 1.8)
  key.position.set(-3, 5, 4)
  scene.add(setting, key, new T.HemisphereLight(0xfff8ed, 0xffddbd, 1.95))
  const camera = new T.OrthographicCamera(-1.6, 1.6, 1.6, -1.6, 0.1, 20)
  camera.position.set(0, 1.98, 7)
  camera.lookAt(0, 1.38, 0.8)
  if (mode) {
    camera.position.set(0, 4.5, 6)
    camera.lookAt(0, 0.95, 0.3)
    camera.zoom = 0.78
    camera.updateProjectionMatrix()
  }
  try {
    for (const side of [-1, 1]) {
      const actor = side < 0 ? await character(avatar) : await guest(npc)
      scene.add(actor.model)
      if (mode) actor.model.position.set(side * 0.56, 0.23, 0.54)
      else actor.model.position.set(side * 0.42, 0.08, 0.94)
      actor.model.rotation.y = -side * (mode === 'visit' ? 0.95 : 0.15)
      actor.animate(side < 0 ? 0.2 : 0.7, false)
    }
    return renderCard(renderer, scene, camera, caption)
  } finally {
    dispose(scene)
  }
}

function guest(id?: string) {
  return id === 'sari' ? character('female', 0xd8485a) : character('male', 0xe07a2c)
}

function renderCard(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, caption: string) {
  const size = 1024
  const target = new T.WebGLRenderTarget(size, size, { colorSpace: T.SRGBColorSpace })
  const previous = renderer.getRenderTarget()
  const pixels = new Uint8Array(size * size * 4)
  try {
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels)
  } finally {
    renderer.setRenderTarget(previous)
    target.dispose()
  }
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size + 96
  const ctx = canvas.getContext('2d')!
  const frame = ctx.createImageData(size, size)
  const stride = size * 4
  for (let i = 0; i < size; i++)
    frame.data.set(pixels.subarray(i * stride, (i + 1) * stride), (size - i - 1) * stride)
  ctx.putImageData(frame, 0, 0)
  ctx.fillStyle = '#fff8e6'
  ctx.fillRect(0, size, size, 96)
  ctx.fillStyle = '#19473c'
  ctx.font = 'bold 38px Nunito, sans-serif'
  ctx.fillText(caption, 38, size + 61)
  ctx.textAlign = 'right'
  ctx.font = 'bold 30px Nunito, sans-serif'
  ctx.fillText('WargaLand   /   Tejakula', size - 38, size + 59)
  return canvas.toDataURL('image/png')
}
