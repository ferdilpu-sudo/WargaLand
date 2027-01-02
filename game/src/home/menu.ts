export const menu = {
  cook: { perkedel: 'Perkedel singkong', sawut: 'Sawut singkong gurih' },
  host: { daun: 'Pincuk daun pisang', tampah: 'Tampah bersama' },
}
export type Meals = { [K in keyof typeof menu]?: keyof (typeof menu)[K] }
