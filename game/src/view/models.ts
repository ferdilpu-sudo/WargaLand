import type { Adult } from '../home/state.ts'

const models = { female: '/warga.glb', male: '/male.glb', kids: '/kids.glb' }
type Kind = Adult | 'kids'
const pending = new Map<Kind, Promise<ArrayBuffer>>()

// Files are self-contained GLBs. Share only the in-flight request with the renderer.
export function modelBytes(kind: Kind) {
  const existing = pending.get(kind)
  if (existing) return existing
  const bytes = fetch(models[kind]).then((response) => {
    if (!response.ok) throw new Error('Model tidak tersedia')
    return response.arrayBuffer()
  })
  pending.set(kind, bytes)
  bytes.catch(() => pending.delete(kind))
  return bytes
}

export async function consumeModel(kind: Kind) {
  const bytes = await modelBytes(kind)
  pending.delete(kind)
  return bytes
}
