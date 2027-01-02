import type { Project } from '../home/state.ts'

type Row = {
  plot: number
  task: number
  npc: number
  started: number
  lease: number
  finished: number | null
  mine: number
  help: number | null
}
// Other workers stay anonymous. A client only learns whether a task is its own.
const columns = `plot,task,npc,started,lease,finished,COALESCE(worker=?1,0) AS mine,
 (SELECT json_extract(state,'$.terrace.help') FROM residents WHERE residents.plot=works.plot) AS help FROM works`

// The resident's own site and every unfinished site whose owner asked for help.
export const visibleWorks = (db: D1Database, account: string) =>
  db
    .prepare(
      `SELECT ${columns} WHERE plot IN (SELECT plot FROM residents WHERE plot IS NOT NULL AND (account=?1
 OR (json_extract(state,'$.terrace.help')=1 AND json_extract(state,'$.terrace.done')=0))) ORDER BY plot,task`,
    )
    .bind(account)

export function projectsFrom(rows: unknown[]) {
  const list: Project[] = []
  for (const { plot, task, npc, started, lease, finished, mine, help } of rows as Row[]) {
    let project = list.find((p) => p.plot === plot)
    if (!project) list.push((project = { plot, help: !!help, tasks: [] }))
    project.tasks[task] = { npc: !!npc, started, lease, finished, mine: !!mine }
  }
  return list
}
export async function readProject(db: D1Database, account: string, plot?: number) {
  if (!plot) return
  const rows = await db.prepare(`SELECT ${columns} WHERE plot=?2 ORDER BY task`).bind(account, plot).all()
  return projectsFrom(rows.results)[0]
}
