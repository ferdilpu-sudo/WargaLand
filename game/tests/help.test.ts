import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { d1 } from './d1.ts'
import { fresh } from '../src/home/needs.ts'
import { start, type State } from '../src/home/state.ts'
import { apply } from '../src/home/transition.ts'
import { enter, execute, village } from '../src/server/store.ts'

function setup() {
  const { db, sqlite } = d1()
  return {
    db,
    sqlite,
    // Work that started long enough ago to be finished.
    skip: () =>
      sqlite.exec(`UPDATE residents SET state=json_set(state,'$.job.ready',unixepoch()-1) WHERE json_type(state,'$.job') IS NOT NULL`),
    async resident(plot: number, extra: Partial<State> = {}) {
      const writer = randomUUID()
      const { account } = await enter(db, 'warga' + plot, writer, 'open')
      let version = 1
      const state = { ...start(), stage: 'home', spawn: true, goal: 'teras', plot, version, balance: 50000, ...extra }
      sqlite
        .prepare(`UPDATE residents SET plot=?,version=1,request_id='setup',command='{}',state=? WHERE account=?`)
        .run(plot, JSON.stringify(state), account)
      return {
        account,
        async send(action: string, value: unknown = null, id: string = randomUUID()) {
          const next = await execute(db, { account, writer }, { action, value, id, version }, 'open')
          version = next.version
          return next
        },
        projects: async () => (await village(db, account, 'open')).projects,
      }
    },
  }
}

test('two accounts finish one terrace, and the helper never edits the owner', async () => {
  const { sqlite, skip, resident } = setup()
  const dini = await resident(1)
  const tono = await resident(2)
  await dini.send('build', [false, false, false])
  // The site is private until the owner opens it.
  assert.deepEqual(await tono.projects(), [])
  await assert.rejects(tono.send('work', { plot: 1, task: 0 }), /belum terbuka/)
  await dini.send('welcome', true)
  await dini.send('work', { plot: 1, task: 0 })
  skip()
  await dini.send('finish')

  const before = sqlite.prepare('SELECT version,state FROM residents WHERE plot=1').get()
  for (const task of [1, 2]) {
    await tono.send('work', { plot: 1, task })
    skip()
    await tono.send('finish')
  }
  assert.deepEqual(sqlite.prepare('SELECT version,state FROM residents WHERE plot=1').get(), before)
  const [seen] = await dini.projects()
  assert.ok(seen.tasks.every((t) => t.finished))
  assert.deepEqual(seen.tasks.map((t) => t.mine), [true, false, false])
  assert.ok(!JSON.stringify(seen).includes(tono.account))
  const helper = JSON.parse(String(sqlite.prepare('SELECT state FROM residents WHERE plot=2').get()!.state)) as State
  // Two tasks at one site are thanked once, and the helper was paid nothing.
  assert.equal(helper.xp?.carpentry, 20)
  assert.deepEqual([helper.harmony, helper.built, helper.balance], [10, 2, 50000])
  const opened = await dini.send('open')
  assert.equal(opened.terrace!.done, true)
  assert.equal(opened.xp?.carpentry, 10)
  assert.deepEqual(await tono.projects(), [])
})

test('two helpers racing for a task, a lost connection and a takeover', async () => {
  const { sqlite, skip, resident } = setup()
  const owner = await resident(1)
  const a = await resident(2)
  const b = await resident(3)
  await owner.send('build', [false, false, false])
  await owner.send('welcome', true)
  const race = await Promise.allSettled([a, b].map((r) => r.send('work', { plot: 1, task: 0 })))
  assert.deepEqual(race.map((r) => r.status).sort(), ['fulfilled', 'rejected'])
  const [first, second] = race[0].status === 'fulfilled' ? [a, b] : [b, a]
  await assert.rejects(owner.send('assign', { task: 0, npc: true }))
  // The first helper disappears. After a minute the owner continues.
  sqlite.exec('UPDATE works SET lease=unixepoch()-1 WHERE task=0')
  await owner.send('work', { plot: 1, task: 0 })
  skip()
  await assert.rejects(first.send('finish'), /baru saja berubah/)
  const quit = await first.send('quit')
  assert.equal(quit.harmony, undefined)
  assert.equal(quit.xp, undefined)
  const id = randomUUID()
  const done = await owner.send('finish', null, id)
  assert.equal(done.harmony, undefined)
  await second.send('work', { plot: 1, task: 1 })
  // Closing the site lets a started task finish but takes no new helpers.
  await owner.send('welcome', false)
  skip()
  assert.equal((await second.send('finish')).harmony, 10)
  await assert.rejects(first.send('work', { plot: 1, task: 2 }), /belum terbuka/)
})

test('goodwill covers three sites a day and each site once', () => {
  const t0 = 1_800_000_000
  let s: State = { ...start(), stage: 'home', spawn: true, goal: 'kebun', plot: 30, needs: fresh(t0) }
  const help = (plot: number, at: number) => {
    const open = { npc: false, started: at, lease: 0, finished: null, mine: false }
    s = apply(s, { action: 'work', value: { plot, task: 0 } }, at, { plot, help: true, tasks: [open, open, open] })
    s = apply(s, { action: 'finish' }, at + 60)
    return s.harmony
  }
  assert.deepEqual([1, 2, 3, 4].map((plot) => help(plot, t0)), [10, 20, 30, 30])
  assert.deepEqual([1, 4, 5].map((plot) => help(plot, t0 + 86400)), [30, 40, 50])
  assert.equal(s.built, 7)
})
