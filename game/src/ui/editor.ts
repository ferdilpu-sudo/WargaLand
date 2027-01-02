import { bounds, type Plan } from '../home/plan.ts'
export function position(p: Plan, key: 'front' | 'back') {
  return { ...p, z: key === 'front' ? 14 - bounds(p).d : 2 }
}

export function change(p: Plan, key: string, value: number) {
  switch (key) {
    case 'left':
      return { ...p, x: p.x - 1 }
    case 'right':
      return { ...p, x: p.x + 1 }
    case 'up':
      return { ...p, z: p.z - 1 }
    case 'down':
      return { ...p, z: p.z + 1 }
    case 'rotate':
      return { ...p, turn: (p.turn + 1) % 4 }
    case 'front':
    case 'back':
      return position(p, key)
    case 'door':
      return { ...p, door: value + 1 }
    case 'frame':
      return { ...p, frame: value }
  }
}
