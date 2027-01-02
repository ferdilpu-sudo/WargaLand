import type { Project } from '../home/state.ts'

type Row = { plot: number; task: number; npc: number; started: number; lease: number; finished: number | null; mine: number }
const columns = 'plot,task,npc,started,lease,finished,COALESCE(worker=?1,0) AS mine FROM works'

// Other workers stay anonymous. A client only learns whether a task is its own.
export const ownWorks = (db: D1Database, account: string) =>
  db
    .prepare(`SELECT ${columns} WHERE plot=(SELECT plot FROM residents WHERE account=?1) ORDER BY plot,task`)
    .bind(account)

export function projectsFrom(rows: unknown[]) {
  const list: Project[] = []
  for (const { plot, task, npc, started, lease, finished, mine } of rows as Row[]) {
    let project = list.find((p) => p.plot === plot)
    if (!project) list.push((project = { plot, tasks: [] }))
    project.tasks[task] = { npc: !!npc, started, lease, finished, mine: !!mine }
  }
  return list
}
export async function readProject(db: D1Database, account: string, plot?: number) {
  if (!plot) return
  const rows = await db.prepare(`SELECT ${columns} WHERE plot=?2 ORDER BY task`).bind(account, plot).all()
  return projectsFrom(rows.results)[0]
}
