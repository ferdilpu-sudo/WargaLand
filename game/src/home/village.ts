// The street in front of the plot, in world metres. Every place faces the road from the north side.
export const sites = { home: -29, balai: -20, bengkel: -11, board: 7.2, warung: 12, well: 18, ronda: 23 }
export type Site = keyof typeof sites

const road = { side: 32, near: 8.6, far: 13.2 }
// Small bridges over the canal lead to the front of each place.
export const bridge = (site: Site) => ({ x: sites[site], half: site === 'board' || site === 'well' ? 0.9 : 2 })

export function onStreet(x: number, z: number) {
  if (z > road.far || z < 7.6) return false
  if (z >= road.near) return Math.abs(x) <= road.side
  return (Object.keys(sites) as Site[]).some((site) => {
    const b = bridge(site)
    return Math.abs(x - b.x) <= b.half
  })
}
