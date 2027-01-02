import { villageTime } from './clock.ts'
import { minutesLeft, statuses } from './garden.ts'
import type { State } from './state.ts'
import { allProjects, progress, projectAt } from './terrace.ts'

// Report what a page must refresh. Undefined means the home looks the same as last time.
export function homeWatch() {
  let shown = '',
    minutes = '',
    ripe = 0
  return (s: State, at: number) => {
    if (s.stage !== 'home') return
    const list = statuses(s, at)
    const own = projectAt(s.plot)
    const works = own ? progress(own, at) : []
    const look = [villageTime(at).period, ...list, ...works.map((t) => t.status)].join()
    const waits = (s.garden ?? []).map((bed) => bed && minutesLeft(bed, at))
    const ends = [s.order?.due, ...works.map((t) => t.end)]
    const others = allProjects().flatMap((p) => progress(p, at).map((t) => p.plot + t.status))
    const left = [...others, ...waits, ...ends.map((end) => end && Math.ceil((end - at) / 60))].join()
    if (look === shown && left === minutes) return
    const count = list.filter((status) => status === 'ripe').length
    const news = { grown: look !== shown, ripened: !!shown && count > ripe }
    ;[shown, minutes, ripe] = [look, left, count]
    return news
  }
}
