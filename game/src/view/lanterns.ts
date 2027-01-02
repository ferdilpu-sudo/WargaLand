import { kit } from './kit.ts'

export function lanterns(style: 'sunset' | 'sea') {
  const k = kit()
  const colors = style === 'sea' ? [0x11bdbc, 0x98e6ff] : [0xf85633, 0xffbf29]
  for (const side of [-1, 1]) {
    const x = side * 1.76
    k.box(0x553826, x, 2.63, 2.82, 0.055, 0.33, 0.055)
    k.part('stem', 0x613326, x, 2.47, 2.82, 0.23, 0.07, 0.23)
    k.part('fruit', colors[0], x, 2.24, 2.82, 0.39, 0.49, 0.39)
    k.part('stem', colors[1], x, 2.24, 2.82, 0.42, 0.12, 0.42)
    k.part('stem', 0x613326, x, 2.01, 2.82, 0.23, 0.07, 0.23)
    k.box(colors[1], x, 1.9, 2.82, 0.07, 0.18, 0.07)
  }
  return k.finish()
}
