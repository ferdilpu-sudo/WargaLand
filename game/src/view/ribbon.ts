import { kit } from './kit.ts'

export function ribbon(x: number, score: number) {
  const k = kit()
  const metal = score >= 6 ? 0xffce39 : score >= 3 ? 0xc8e2f5 : 0xd08b55
  for (const side of [-1, 1])
    k.box(0xa22039, x + side * 0.069, 1.35, 2.66, 0.108, 0.37, 0.025, side * 0.23)
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5
    k.part('fruit', 0xe53549, x + Math.sin(angle) * 0.128, 1.59 + Math.cos(angle) * 0.128,
      2.68, 0.13, 0.13, 0.08)
  }
  k.part('stem', metal, x, 1.59, 2.72, 0.27, 0.06, 0.27, 0, 0, Math.PI / 2)
  return k.finish()
}
