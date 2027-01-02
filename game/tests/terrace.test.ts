import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { d1 } from './d1.ts'
import { fresh } from '../src/home/needs.ts'
import { start, type Project, type State } from '../src/home/state.ts'
import { complete, npcTime, progress, quote, record } from '../src/home/terrace.ts'
import { apply } from '../src/home/transition.ts'
import { current, enter, execute, village } from '../src/server/store.ts'

const t0 = 1_800_000_000
const home = (balance: number, extra: Partial<State> = {}): State => ({
  ...start(), stage: 'home', spawn: true, goal: 'teras', plot: 1, balance, needs: fresh(t0), ...extra,
})
// One resident with the bookkeeping of the offline edition.
function solo(s: State) {
  let project: Project | undefined
  return {
    get s() { return s },
    get project() { return project! },
    act(action: string, value: unknown = null, at = t0) {
      const next = apply(s, { action, value }, at, project)
      project = record(project, s, next, at)
      s = next
      return s
    },
  }
}
const statuses = (p: Project, at: number) => progress(p, at).map((t) => t.status)

test('the quote matches the worked example in the design', () => {
  const left = (tasks: number) => quote(home(60000), [0, 1, 2].map((i) => i < tasks)).left
  assert.equal(quote(home(60000), [false, false, false]).materials, 50000)
  assert.deepEqual([0, 1, 2, 3].map(left), [10000, 5000, 0, -5000])
  const me = solo(home(60000))
  assert.throws(() => me.act('build', [true, true, true]), /belum cukup/)
  for (const bad of [null, [true], [1, 0, 0], 'x']) assert.throws(() => me.act('build', bad))
  me.act('build', [true, true, false])
  assert.deepEqual([me.s.balance, me.s.materials], [0, { ubin: 0, tiang: 0, panel: 0 }])
  assert.throws(() => me.act('build', [false, false, false]))
  assert.throws(() => solo(home(60000, { goal: 'kebun' })).act('build', [false, false, false]))
})

test('a resident builds alone in order, then opens the terrace', () => {
  const me = solo(home(50000))
  me.act('build', [false, false, false])
  assert.throws(() => me.act('work', { plot: 1, task: 1 }), /belum bisa/)
  assert.throws(() => me.act('open'), /belum selesai/)
  let at = t0
  for (const task of [0, 1, 2]) {
    me.act('work', { plot: 1, task }, at)
    assert.throws(() => me.act('finish', null, at + 39), /belum selesai/)
    assert.throws(() => me.act('wash', null, at), /tugas bangunan/)
    me.act('finish', null, (at += 40))
  }
  assert.deepEqual([me.s.needs!.energy, me.s.needs!.clean, me.s.needs!.mood, me.s.built], [56, 68, 80, 3])
  me.act('open', null, at)
  assert.equal(me.s.terrace!.done, true)
  assert.throws(() => me.act('open', null, at))
  assert.equal(me.s.balance, 0)
})

test('low conditions are read before the work starts', () => {
  const me = solo(home(50000, { needs: { ...fresh(t0), energy: 24, fed: 24 } }))
  me.act('build', [false, false, false])
  me.act('work', { plot: 1, task: 0 })
  assert.equal(me.s.job!.ready, t0 + 46)
  me.act('finish', null, t0 + 46)
  assert.equal(me.s.needs!.energy, 14)
})

test('hired tasks run in sequence while the owner is away', () => {
  const me = solo(home(60000))
  me.act('build', [true, true, false])
  const at = (n: number) => statuses(me.project, t0 + n)
  assert.deepEqual(at(0), ['npc', 'waiting', 'waiting'])
  assert.deepEqual(at(npcTime), ['done', 'npc', 'waiting'])
  assert.deepEqual(at(npcTime * 2), ['done', 'done', 'ready'])
  // Days later nothing has been lost and nothing is repeated.
  assert.deepEqual(at(9 * 86400), ['done', 'done', 'ready'])
  assert.equal(complete(me.project, t0 + 9 * 86400), false)
})

test('an unstarted task changes hands with a full refund', () => {
  const me = solo(home(60000))
  me.act('build', [true, true, false])
  assert.throws(() => me.act('assign', { task: 0, npc: false }), /sudah dimulai/)
  me.act('assign', { task: 1, npc: false })
  assert.equal(me.s.balance, 5000)
  me.act('assign', { task: 2, npc: true })
  assert.equal(me.s.balance, 0)
  assert.throws(() => me.act('assign', { task: 2, npc: true }))
  assert.throws(() => me.act('assign', { task: 1, npc: true }), /tukang/)
  me.act('work', { plot: 1, task: 1 }, t0 + npcTime)
  me.act('quit', null, t0 + npcTime + 5)
  assert.deepEqual([me.s.needs!.energy, me.s.built], [80, undefined])
  assert.deepEqual(statuses(me.project, t0 + npcTime + 5), ['done', 'ready', 'waiting'])
})

test('the server keeps one project, one payment and one receipt', async () => {
  const { db, sqlite } = d1()
  const writer = randomUUID()
  const { account } = await enter(db, 'dini', writer, 'open')
  const auth = { account, writer }
  sqlite
    .prepare(`UPDATE residents SET plot=1,version=1,request_id='setup',command='{}',state=? WHERE account=?`)
    .run(JSON.stringify({ ...home(55000), version: 1, needs: undefined }), account)
  const send = (action: string, value: unknown, version: number, id: string = randomUUID()) =>
    execute(db, auth, { action, value, version, id }, 'open')
  const id = randomUUID()
  const built = await send('build', [false, true, false], 1, id)
  assert.deepEqual(await send('build', [false, true, false], 1, id), built)
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM works').get()?.n, 3)
  assert.equal((await current(db, auth)).balance, 0)

  const taken = await send('work', { plot: 1, task: 0 }, 2)
  const [project] = (await village(db, account, 'open')).projects
  assert.deepEqual(project.tasks.map((t) => [t.npc, t.mine]), [[false, true], [true, false], [false, false]])
  await assert.rejects(send('finish', null, 3), /belum selesai/)
  const ago = (seconds: number) =>
    sqlite.exec(`UPDATE residents SET state=json_set(state,'$.job.ready',unixepoch()-${seconds})`)
  ago(1)
  const finishId = randomUUID()
  const finished = await send('finish', null, taken.version, finishId)
  assert.equal(finished.built, 1)
  assert.equal(finished.xp?.carpentry, 10)
  assert.deepEqual(await send('finish', null, taken.version, finishId), finished)
  await assert.rejects(send('finish', null, 4))
  // The hired helper starts after the floor.
  await assert.rejects(send('work', { plot: 1, task: 2 }, 4), /belum bisa/)
  sqlite.exec('UPDATE works SET started=started-500,finished=finished-500')
  await send('work', { plot: 1, task: 2 }, 4)
  await send('quit', null, 5)
  assert.equal(sqlite.prepare('SELECT worker FROM works WHERE task=2').get()?.worker, null)
  await send('work', { plot: 1, task: 2 }, 6)
  ago(1)
  await send('finish', null, 7)
  assert.equal((await send('open', null, 8)).terrace!.done, true)
  assert.equal((await current(db, auth)).xp?.carpentry, 20)
  for (const value of [{ plot: 2, task: 0 }, { plot: 'x' }, null]) await assert.rejects(send('work', value, 9))
})

test('private terrace celebration validates the project, guest, dish and available stock', () => {
  const command = { action: 'celebrate', value: { guest: 'sari', dish: 'chips' } }
  const s = home(123, { bag: 2, chest: 6, feast: 2, chips: 4, chipBag: 1 })
  assert.throws(() => apply(s, command, t0))
  s.terrace = { started: 1, done: false, npc: [false, false, false] }
  assert.throws(() => apply(s, command, t0))
  s.terrace.done = true
  for (const value of [null, { guest: 'all', dish: 'chips' }, { guest: 'harjo', dish: 'credit' }])
    assert.throws(() => apply(s, { action: 'celebrate', value }, t0))
  assert.throws(() => apply({ ...s, chipBag: 0 }, command, t0))
  const chips = apply(s, command, t0)
  assert.deepEqual([chips.chipBag, chips.bag, chips.chips, chips.balance], [0, 2, 4, 123])
  assert.equal(chips.celebration?.guest, 'sari')
  assert.equal(chips.harjo, undefined)
  const roots = { action: 'celebrate', value: { guest: 'harjo', dish: 'cassava' } }
  assert.throws(() => apply(chips, roots, t0))
  assert.throws(() => apply({ ...s, bag: 1 }, roots, t0))
  const boiled = apply(s, roots, t0)
  assert.deepEqual([boiled.bag, boiled.feast, boiled.chest, boiled.chipBag], [0, 2, 6, 1])
  assert.equal(boiled.celebration?.guest, 'harjo')
})

test('a retried celebration returns the same D1 receipt and spends only one pack', async () => {
  const { db, sqlite } = d1()
  const writer = randomUUID()
  const { account } = await enter(db, 'warga1', writer, 'open')
  const state = home(0, { version: 1, chipBag: 2, terrace: { started: 1, done: true, npc: [false, false, false] } })
  sqlite.prepare("UPDATE residents SET plot=1,version=1,request_id='seed',command='{}',state=? WHERE account=?")
    .run(JSON.stringify(state), account)
  const command = { action: 'celebrate', value: { guest: 'harjo', dish: 'chips' }, id: randomUUID(), version: 1 }
  const send = () => execute(db, { account, writer }, command, 'open')
  const first = await send()
  assert.deepEqual(await send(), first)
  await assert.rejects(execute(db, { account, writer }, { ...command, version: 2, id: randomUUID() }, 'open'))
  assert.equal((await current(db, { account, writer })).chipBag, 1)
})
