import { bridge, sites, type Site } from '../home/village.ts'
import type { Kit } from './kit.ts'

const wood = 0x8a5630,
  pale = 0xc98f55,
  tile = 0xa14624

function posts({ box }: Kit, x: number, z: number, w: number, d: number, h: number) {
  for (const a of [-w / 2, w / 2]) for (const b of [-d / 2, d / 2]) box(wood, x + a, h / 2, z + b, 0.2, h, 0.2)
}
function house({ box, part }: Kit, x: number, wall: number, roof = tile) {
  box(wall, x, 1.4, 4, 5.6, 2.8, 4.6)
  part('roof', roof, x, 3.9, 4, 7, 2.2, 6.1)
}
// An open front with a counter, goods and a striped awning.
function warung(k: Kit, x: number) {
  const { box, part } = k
  house(k, x, 0xffe1ac)
  box(0x75432b, x - 1.9, 1.1, 6.33, 1, 2.1, 0.1)
  box(0x5b3320, x + 0.6, 1.55, 6.33, 3.4, 1.5, 0.1)
  for (let n = 0; n < 12; n++) box(n % 2 ? 0xe78442 : 0xffebae, x - 2.75 + n * 0.5, 2.6, 6.95, 0.51, 0.12, 1.3, 0, 0, 0.23)
  box(pale, x - 0.9, 0.5, 7.25, 2.2, 1, 0.5)
  for (const [i, color] of [0xffe2a2, 0xe2574c, 0x7aaf43].entries()) {
    part('stem', wood, x - 1.6 + i * 0.7, 1.08, 7.25, 0.56, 0.18, 0.5)
    for (const side of [-0.12, 0.12]) part('fruit', color, x - 1.6 + i * 0.7 + side, 1.22, 7.25, 0.26, 0.24, 0.26)
  }
}
// Open workshop with a bench, a plank pile and a saw horse.
function bengkel(k: Kit, x: number) {
  const { box, part } = k
  posts(k, x, 4.6, 5, 4, 2.6)
  box(0xb98a55, x, 1.3, 2.7, 5, 2.6, 0.15)
  part('roof', 0x7c4a26, x, 3.4, 4.6, 6.8, 1.7, 5.8)
  box(pale, x - 1.2, 0.82, 5.6, 2, 0.14, 0.8)
  for (const a of [-2, -0.4]) box(wood, x + a, 0.4, 5.6, 0.14, 0.8, 0.6)
  for (let i = 0; i < 5; i++) box(i % 2 ? pale : 0xe0ad6f, x + 1.5, 0.12 + i * 0.13, 4.4, 1.3, 0.11, 2.6)
}
// The open hall. Residents rest, eat and talk here.
function balai(k: Kit, x: number) {
  const { box, part } = k
  box(0xd8c39a, x, 0.12, 4.4, 6.2, 0.24, 4.8)
  posts(k, x, 4.4, 5.6, 4.2, 2.8)
  posts(k, x, 4.4, 1.8, 4.2, 2.8)
  part('roof', tile, x, 3.9, 4.4, 8, 2.3, 6.6)
  part('roof', 0xc05a30, x, 5.3, 4.4, 2.4, 1, 2)
  for (const z of [3, 5]) box(pale, x - 1.5, 0.55, z, 2.2, 0.12, 0.5)
  box(0xb5552e, x + 1.4, 0.27, 4.2, 2, 0.04, 1.6)
  part('fruit', 0xffe2a2, x + 1.4, 0.45, 4.2, 0.5, 0.3, 0.5)
}
function harjoHome(k: Kit, x: number) {
  const { box } = k
  house(k, x, 0xcfe0b8)
  box(0x75432b, x, 1.1, 6.33, 1, 2.1, 0.1)
  for (const a of [-1.8, 1.8]) box(0x4f8f8a, x + a, 1.5, 6.33, 1, 1.1, 0.1)
  box(0xe2a15f, x, 0.1, 6.9, 5, 0.18, 1.2)
  box(pale, x - 1.5, 0.5, 6.8, 1.7, 0.12, 0.5)
}
function ronda(k: Kit, x: number) {
  const { box, part } = k
  box(pale, x, 0.55, 5.4, 3, 0.16, 2.4)
  posts(k, x, 5.4, 2.8, 2.2, 2.5)
  box(0x9c6a3c, x, 1.4, 4.3, 2.8, 1.6, 0.1)
  part('roof', 0x5d7f3a, x, 3.1, 5.4, 4.2, 1.3, 3.6)
  // The wooden slit drum used to call the village.
  part('stem', 0x6b3d20, x - 1.7, 1.7, 6.7, 0.3, 0.8, 0.3)
}
function well({ part, box }: Kit, x: number) {
  part('stem', 0x9aa39a, x, 0.4, 6.8, 1.5, 0.8, 1.5)
  part('stem', 0x3f8fa0, x, 0.79, 6.8, 1.15, 0.06, 1.15)
  for (const a of [-0.75, 0.75]) box(wood, x + a, 1.1, 6.8, 0.14, 2.2, 0.14)
  box(wood, x, 2.1, 6.8, 1.7, 0.14, 0.14)
  part('stem', 0xc98f55, x + 0.2, 1.3, 6.8, 0.36, 0.34, 0.36)
}
function board({ box }: Kit, x: number) {
  for (const a of [-0.7, 0.7]) box(wood, x + a, 0.9, 6.9, 0.12, 1.8, 0.12)
  box(0x6f4225, x, 1.35, 6.9, 1.6, 1, 0.1)
  for (const [i, color] of [0xfff8dc, 0xffd875, 0xbfe0d0].entries()) box(color, x - 0.48 + i * 0.48, 1.35, 6.97, 0.36, 0.52, 0.04)
}

export function places(k: Kit) {
  harjoHome(k, sites.home)
  balai(k, sites.balai)
  bengkel(k, sites.bengkel)
  board(k, sites.board)
  warung(k, sites.warung)
  well(k, sites.well)
  ronda(k, sites.ronda)
  for (const site of Object.keys(sites) as Site[]) {
    const { x, half } = bridge(site)
    k.box(0xc99155, x, 0.06, 8.15, half * 2 + 0.3, 0.12, 1.3)
    k.box(0xe2cf9a, x, -0.01, 7.1, half * 2 + 0.3, 0.06, 1.2)
  }
}
