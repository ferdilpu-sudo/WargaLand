import { celebrate } from './celebration.ts'
import { decorate } from './decor.ts'
import { practice } from './skills.ts'
import { realDay } from './clock.ts'
import { check, integer } from './plan.ts'
import { duration, labor, low } from './needs.ts'
import type { Project, State, Task } from './state.ts'

export const wage = 5000
export const workTime = 40
// Test parameter. Hired help is slower but works while the owner is away.
export const npcTime = 120
const leaseTime = 60
export const parts = [
  { name: 'Lantai', material: 'ubin', need: 6, price: 5000 },
  { name: 'Tiang', material: 'tiang', need: 2, price: 10000 },
  { name: 'Atap', material: 'panel', need: 6, price: 2500 },
] as const

export const stock = (s: State) => s.materials ?? { ubin: 2, tiang: 0, panel: 2 }
export function quote(s: State, npc: boolean[]) {
  const rows = parts.map(({ name, material, need, price }) => {
    const owned = Math.min(need, stock(s)[material])
    return { name, material, need, owned, price, subtotal: (need - owned) * price }
  })
  const materials = rows.reduce((sum, r) => sum + r.subtotal, 0)
  const wages = npc.filter(Boolean).length * wage
  return { rows, materials, wages, total: materials + wages, left: s.balance - materials - wages }
}

export type Status = 'done' | 'npc' | 'busy' | 'ready' | 'waiting'
// Floor, posts and roof follow one another. Hired tasks finish by themselves, even with nobody online.
export function progress(project: Project, at: number) {
  let previous: number | undefined = 0
  return project.tasks.map((task): { status: Status; end?: number } => {
    const begin = previous
    previous = undefined
    if (task.finished !== null) {
      previous = task.finished
      return { status: 'done' }
    }
    if (begin === undefined) return { status: 'waiting' }
    if (!task.npc) return task.lease > at && !task.mine ? { status: 'busy', end: task.lease } : { status: 'ready' }
    const end = Math.max(begin, task.started) + npcTime
    if (at < end) return { status: 'npc', end }
    previous = end
    return { status: 'done' }
  })
}
export const complete = (project: Project, at: number) => progress(project, at).every((t) => t.status === 'done')

// Projects as last reported by the server.
let projects: Project[] = []
export function setProjects(list: Project[] = []) {
  projects = list
}
export const allProjects = () => projects
export const openSites = (plot: number | null) => projects.filter((p) => p.help && p.plot !== plot)
export const projectAt = (plot: number | null) => projects.find((p) => p.plot === plot)

const builds = ['celebrate', 'decorate', 'build', 'work', 'finish', 'quit', 'assign', 'open', 'welcome']
export const isBuild = (action: string) => builds.includes(action)
// The project an action depends on, so the server can read it first.
export function projectPlot(s: State, { action, value }: { action: string; value?: unknown }) {
  if (action === 'work') return Number((value as { plot?: unknown } | null)?.plot) || undefined
  if (action === 'assign' || action === 'open') return s.plot ?? undefined
}

function begin(s: State, value: unknown, at: number) {
  check(s.goal === 'teras' && !s.terrace, 'Pilih rencana teras dulu di Agenda.')
  check(Array.isArray(value) && value.length === 3 && value.every((v) => typeof v === 'boolean'))
  const npc = value as boolean[]
  const { rows, left } = quote(s, npc)
  check(left >= 0, 'Uangmu belum cukup untuk pembagian ini.')
  const owned = { ...stock(s) }
  for (const { material, owned: used } of rows) owned[material] -= used
  s.materials = owned
  s.balance = left
  s.terrace = { started: at, done: false, npc }
}

function take(s: State, value: unknown, at: number, project?: Project) {
  check(!s.job, 'Selesaikan tugasmu dulu.')
  check(project && (project.plot === s.plot || project.help), 'Proyek ini belum terbuka untukmu.')
  const task = integer((value as { task?: unknown }).task, 2)
  check(progress(project, at)[task].status === 'ready', 'Tugas ini belum bisa dikerjakan.')
  // Condition is read once, before the work starts.
  s.job = { plot: project.plot, task, ready: at + duration(s, workTime, at), hungry: s.needs!.fed < low }
}

function assign(s: State, value: unknown, at: number, project?: Project) {
  check(project && s.terrace && !s.terrace.done)
  const { task: index, npc } = (value ?? {}) as { task?: unknown; npc?: unknown }
  const task = integer(index, 2)
  check(typeof npc === 'boolean' && s.terrace.npc[task] !== npc)
  const { status } = progress(project, at)[task]
  check(status === 'waiting' || (npc && status === 'ready'), 'Tugas ini sudah dimulai.')
  s.balance += npc ? -wage : wage
  check(s.balance >= 0, 'Uangmu belum cukup untuk tukang.')
  s.terrace.npc[task] = npc
}

export const helpLimit = 3
// Ten goodwill for the first finished task at each site, for three sites a day.
function thank(s: State, plot: number, at: number) {
  const day = realDay(at)
  const helped = (s.helped ??= { day, count: 0, plots: [] })
  if (helped.day !== day) Object.assign(helped, { day, count: 0 })
  if (helped.plots.includes(plot) || helped.count >= helpLimit) return
  helped.plots.push(plot)
  helped.count++
  s.harmony = (s.harmony ?? 0) + 10
}

export function construct(s: State, action: string, value: unknown, at: number, project?: Project) {
  switch (action) {
    case 'celebrate':
      return celebrate(s, value, at)
    case 'decorate':
      return decorate(s,value)
    case 'build':
      return begin(s, value, at)
    case 'work':
      return take(s, value, at, project)
    case 'assign':
      return assign(s, value, at, project)
    case 'welcome':
      check(s.terrace && !s.terrace.done && typeof value === 'boolean')
      s.terrace.help = value
      return
    case 'open':
      check(project && s.terrace && !s.terrace.done && complete(project, at), 'Teras belum selesai.')
      s.terrace.done = true
      delete s.terrace.help
      return
  }
  endWork(s, action, at)
}

function endWork(s: State, action: string, at: number) {
  const { job } = s
  check(job, 'Tidak ada tugas yang sedang dikerjakan.')
  delete s.job
  if (action === 'quit') return
  check(at >= job.ready, 'Pekerjaan belum selesai.')
  s.built = (s.built ?? 0) + 1
  practice(s, 'carpentry', 'active')
  if (job.plot !== s.plot) thank(s, job.plot, at)
  labor(s, 'teras-' + job.task, { heavy: true, hungry: job.hungry, mud: job.task ? 0 : 12 }, at)
}

// The same bookkeeping as the database triggers, for the offline edition with one resident.
export function record(project: Project | undefined, prev: State, next: State, at: number) {
  if (!next.terrace) return project
  const blank = (npc: boolean): Task => ({ npc, started: at, lease: 0, finished: null, mine: false })
  if (!project || !prev.terrace) return { plot: next.plot!, tasks: next.terrace.npc.map(blank) }
  const tasks = project.tasks.map((t, i) => (t.npc === next.terrace!.npc[i] ? { ...t } : blank(next.terrace!.npc[i])))
  if (next.job && !prev.job) Object.assign(tasks[next.job.task], { mine: true, lease: at + leaseTime })
  if (prev.job && !next.job) {
    const built = (next.built ?? 0) > (prev.built ?? 0)
    Object.assign(tasks[prev.job.task], { mine: false, lease: 0, finished: built ? at : null })
  }
  return { ...project, help: next.terrace.help, tasks }
}
