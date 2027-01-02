// Paths use the same 512 × 128 space in the preview and on the facade.
export const plates = {
  plain: { name: 'Polos', color: '#12423b', path: '' },
  flower: {
    name: 'Kembang melati', color: '#762e40',
    path: 'M54 29 Q72 43 62 56 Q75 46 89 64 Q75 82 62 72 Q72 85 54 99 Q36 85 46 72 Q33 82 19 64 Q33 46 46 56 Q36 43 54 29Z',
  },
  wave: {
    name: 'Ombak Tejakula', color: '#16476b',
    path: 'M20 76 Q35 76 44 52 Q57 23 85 50 Q58 42 65 65 Q70 75 89 69 Q77 88 54 73 Q36 90 20 76Z M23 88 Q40 92 54 82 Q68 92 86 88 Q70 104 54 94 Q36 104 23 88Z',
  },
}
export type Motif = keyof typeof plates

export function isMotif(value: unknown): value is Motif {
  return typeof value === 'string' && Object.hasOwn(plates, value)
}
