import { whereabouts } from './harjo.ts'
import { check } from './plan.ts'
import { practice, rank } from './skills.ts'
import type { State } from './state.ts'
import { sites, type Site } from './village.ts'

export const landmarks: Record<Site, string> = {
  home: 'Teras Pak Harjo',
  balai: 'Balai warga',
  bengkel: 'Bengkel',
  board: 'Papan kerja bakti',
  warung: 'Warung Bu Sari',
  well: 'Sumur',
  ronda: 'Pos ronda',
}
export const route = Object.keys(landmarks) as Site[]

export function destination(id: unknown, at: number): Site | undefined {
  if (id === 'harjo') return whereabouts(at).site
  if (id === 'help') return 'board'
  if (id === 'warung' || id === 'balai') return id
}

function validateSite(site: unknown, at: number): Site {
  const post = whereabouts(at).site
  if (site === post) return post
  check(site === 'board' || site === 'balai' || site === 'warung', 'Lokasi tidak dikenal.')
  return site
}

export function recordVisit(s: State, action: string, value: unknown, at: number) {
  if (action !== 'discover' && action !== 'wash') return
  const site = action === 'wash' ? 'well' : validateSite(value, at)
  const album = (s.discoveries ??= {})
  if (album[site] !== undefined) return
  album[site] = at
  practice(s, 'exploration', 'active')
}

export function canRetrace(s: State) {
  return s.stage === 'home' && rank(s.xp?.exploration).level >= 2
}

export function waypoint(s: State, key: string) {
  const site = route.find((id) => key === 'route-' + id)
  if (!site || !canRetrace(s) || s.discoveries?.[site] === undefined) return
  return { label: landmarks[site], stand: { x: sites[site], z: 8 } }
}
