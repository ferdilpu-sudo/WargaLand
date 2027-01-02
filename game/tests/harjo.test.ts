import { realDay } from '../src/home/clock.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { d1 } from './d1.ts'
import { bond, friendship, isFriend, offer, topic, whereabouts } from '../src/home/harjo.ts'
import { fresh } from '../src/home/needs.ts'
import { start, type State } from '../src/home/state.ts'
import { apply } from '../src/home/transition.ts'
import { enter, execute } from '../src/server/store.ts'

const day = 1800
const t0 = 1_800_000_000
const hour = (n: number, days = 0) => t0 + days * day + n * 75
const home = (sold: number, stored: number, feast: number, extra: Partial<State> = {}): State => ({
  ...start(), stage: 'home', spawn: true, goal: 'teras', plot: 1, needs: fresh(t0), feast,
  firstHarvest: { sold, stored, feast, income: sold * 4000 }, ...extra,
})
const act = (s: State, action: string, at: number) => apply(s, { action }, at)

test('his public place follows the village clock', () => {
  const places = [7, 12, 18, 23, 3].map((h) => whereabouts(hour(h)).place)
  assert.deepEqual(places, ['bengkel', 'proyek balai', 'teras rumahnya', 'pos ronda', 'pos ronda'])
  assert.equal(whereabouts(hour(9)).minutes, 2)
  assert.equal(whereabouts(hour(23)).minutes, 8)
})

test('the second meeting remembers what happened to the first harvest', () => {
  const first = (s: State) => topic(s, hour(7))
  assert.equal(first(home(6, 0, 0)), 'panen-jual')
  assert.equal(first(home(0, 6, 0)), 'panen-simpan')
  // Mixed baskets follow the order meal, sale, storage.
  assert.equal(first(home(2, 2, 2)), 'janji')
  assert.equal(first(home(4, 2, 0)), 'panen-jual')
  const hosted = act(home(4, 0, 2), 'host', hour(18))
  assert.equal(topic(hosted, hour(7, 1)), 'jamuan')
  // Other news waits behind the harvest.
  assert.equal(first(home(0, 6, 0, { garden: [], orders: 2 })), 'panen-simpan')
})

test('an opening line never repeats while another is available', () => {
  let s = home(2, 2, 2, { garden: [], orders: 1 })
  let last: string | undefined
  for (let i = 0; i < 40; i++) {
    s = act(s, 'chat', hour(i % 24))
    assert.notEqual(bond(s).last, last)
    last = bond(s).last
  }
  assert.ok(['janji', 'pesanan', 'kebun'].every((id) => bond(s).topics.includes(id)))
})

test('closeness grows by 2 for news and 5 for a meal, up to 10 each real day', () => {
  let s = act(home(6, 0, 0), 'chat', hour(7))
  assert.equal(bond(s).closeness, 2)
  for (let i = 0; i < 48; i++) s = act(s, 'chat', hour(i))
  assert.equal(bond(s).closeness, 10)
  s = act({ ...s, bag: 20 }, 'host', hour(18))
  assert.equal(bond(s).closeness, 10)
  for (let i = 1; i <= 2; i++) s = act(act(s, 'host', hour(18, i * 48)), 'host', hour(18, i * 48))
  assert.equal(bond(s).closeness, 30)
  assert.ok(isFriend(bond(s)))
  const dirty = home(6, 0, 0)
  dirty.needs!.clean = 24
  assert.equal(bond(act(dirty, 'chat', hour(7))).closeness, 1.6)
})

test('talking lifts the mood once per village day', () => {
  const s = home(6, 0, 0)
  s.needs!.mood = 10
  const once = act(s, 'chat', hour(7))
  assert.equal(once.needs!.mood, 35)
  const twice = act(once, 'chat', hour(8))
  assert.equal(twice.needs!.mood, 35)
  assert.equal(act(twice, 'chat', hour(8, 1)).needs!.mood, 60)
})

test('a meal needs the evening and two cassava, reserved ones first', () => {
  const s = home(3, 0, 1, { bag: 1 })
  Object.assign(s.needs!, { fed: 20, at: hour(18) })
  assert.throws(() => act(s, 'host', hour(12)), /sore/)
  const after = act(s, 'host', hour(18))
  assert.deepEqual([after.feast, after.bag, after.needs!.fed, bond(after).hosted], [0, 0, 65, 1])
  assert.throws(() => act(after, 'host', hour(18)), /dua singkong/)
})

test('the gift matches the harvest and is given once', () => {
  assert.throws(() => act(home(6, 0, 0), 'gift', hour(7)))
  const sold = act(home(6, 0, 0), 'chat', hour(7))
  assert.equal(offer(sold), 'lapak')
  const stored = act(act(home(0, 6, 0), 'chat', hour(7)), 'gift', hour(7))
  assert.equal(bond(stored).gift, 'pot')
  assert.throws(() => act(stored, 'gift', hour(8)))
})

test('two residents greeting him together get the same place and their own follow-up', async () => {
  const { db, sqlite } = d1()
  const greet = async (plot: number, state: State) => {
    const writer = randomUUID()
    const { account } = await enter(db, 'warga' + plot, writer, 'open')
    sqlite
      .prepare(`UPDATE residents SET plot=?,version=1,request_id='setup',command='{}',state=? WHERE account=?`)
      .run(plot, JSON.stringify({ ...state, plot, version: 1 }), account)
    return execute(db, { account, writer }, { action: 'chat', id: randomUUID(), version: 1 }, 'open')
  }
  const [a, b] = await Promise.all([greet(1, home(6, 0, 0)), greet(2, home(0, 6, 0))])
  assert.deepEqual([a.harjo!.last, b.harjo!.last], ['panen-jual', 'panen-simpan'])
})

test('cooking variations validate before rewards and preserve basic meals', () => {
  const s = home(0, 4, 2, { chest: 4, xp: { cooking: 40 } })
  const meal = (state: State, action: string, value: unknown) => apply(state, { action, value }, hour(18))
  assert.throws(() => meal(s, 'cook', 'perkedel'), /tingkat 2/)
  assert.throws(() => meal(s, 'host', 'daun'), /tingkat 2/)
  const ready = act(s, 'cook', hour(18))
  for (const value of ['daun', 'constructor', ['perkedel'], 1])
    assert.throws(() => meal(ready, 'cook', value), /tidak tersedia/)
  assert.throws(() => meal(ready, 'host', 'sawut'), /tidak tersedia/)
  assert.throws(() => apply(ready, { action: 'host', value: 'daun' }, hour(10)), /sore/)
  for (const cook of ['perkedel', 'sawut']) {
    const fed = meal(ready, 'cook', cook)
    assert.deepEqual(fed, { ...act(ready, 'cook', hour(18)), meals: { cook } })
    assert.equal(fed.xp?.cooking, 60)
    assert.throws(() => meal(fed, 'cook', cook), /dua singkong/)
    for (const host of ['daun', 'tampah']) {
      const served = meal(fed, 'host', host)
      assert.deepEqual(served, { ...act(fed, 'host', hour(18)), meals: { cook, host } })
      assert.throws(() => meal(served, 'host', host), /dua singkong/)
    }
  }
})

test('a friend can share lunch once per Bali day without consuming the player’s stock', () => {
  const harjo = { closeness: 20, hosted: 1, day: 0, points: 0, topics: ['jamuan'] }
  const s = home(0, 0, 6, { harjo, needs: { ...fresh(t0), fed: 20, mood: 10 } })
  const midnight = t0 + 86400 - ((t0 + 8 * 3600) % 86400)
  for (const change of [{ hosted: 0 }, { closeness: 19 }])
    assert.throws(() => act({ ...s, harjo: { ...harjo, ...change } }, 'dine', t0), /Undangan/)
  const lunch = act(s, 'dine', t0)
  assert.deepEqual([lunch.needs?.fed, lunch.needs?.mood, lunch.feast, lunch.harjo?.hosted], [65, 35, 6, 1])
  assert.equal(lunch.harjo?.closeness, 20)
  assert.throws(() => act(lunch, 'dine', midnight - 1), /Undangan/)
  assert.equal(act(lunch, 'dine', midnight).harjo?.invitedDay, lunch.harjo!.invitedDay! + 1)
})

test('the snack request uses loose stock only and the daily friendship cap still applies', () => {
  const s = home(6, 0, 0, { chips: 2, listing: { quantity: 1, unit: 7500, ticket: 2 } })
  assert.throws(() => act(s, 'acceptSnack', t0))
  const friend = { closeness: 50, hosted: 1, day: realDay(t0), points: 9, topics: [] }
  s.harjo = friend
  assert.equal(friendship(friend), 'Teman')
  assert.throws(() => act(s, 'shareSnack', t0))
  const accepted = act(s, 'acceptSnack', t0)
  assert.throws(() => act(accepted, 'acceptSnack', t0))
  assert.throws(() => act(accepted, 'finishSnack', t0))
  assert.throws(() => act(accepted, 'shareSnack', t0), /keripik di tas/)
  const shared = act({ ...accepted, chipBag: 1 }, 'shareSnack', t0)
  assert.deepEqual([shared.chips, shared.listing, shared.chipBag, shared.harjo?.closeness], [2, s.listing, 0, 51])
  assert.equal(friendship(bond(shared)), 'Teman')
  const done = act(shared, 'finishSnack', t0)
  assert.equal(friendship(bond(done)), 'Sahabat')
  assert.equal(friendship({ ...bond(done), closeness: 49 }), 'Teman')
  assert.throws(() => act(done, 'finishSnack', t0))
})

test('seller retries cannot spend a second pack or repeat the friendship reward', async () => {
  const { db, sqlite } = d1()
  const writer = randomUUID()
  const { account } = await enter(db, 'warga1', writer, 'open')
  const s = home(6, 0, 0, { version: 1, chipBag: 2,
    harjo: { closeness: 45, hosted: 1, points: 0, day: 0, topics: [], snack: 'accepted' } })
  sqlite.prepare("UPDATE residents SET plot=1,version=1,request_id='seed',command='{}',state=? WHERE account=?")
    .run(JSON.stringify(s), account)
  const command = { action: 'shareSnack', id: randomUUID(), version: 1 }
  const send = () => execute(db, { account, writer }, command, 'open')
  const first = await send()
  assert.deepEqual(await send(), first)
  assert.equal(first.chipBag, 1)
  assert.equal(first.harjo?.closeness, 50)
  await assert.rejects(execute(db, { account, writer }, { ...command, id: randomUUID(), version: 2 }, 'open'))
})

test('only a close friend can carve a private plate without changing the household', () => {
  const s = home(6, 0, 0, { harjo: { closeness: 50, hosted: 1, topics: [], day: 0, points: 0 } })
  const carve = (state: State, value: unknown) => apply(state, { action: 'carve', value }, t0)
  assert.throws(() => carve(s, 'flower'), /Sahabat/)
  s.harjo!.snack = 'done'
  for (const bad of ['constructor', 'plain', 'random', null, ['wave']]) assert.throws(() => carve(s, bad))
  const flower = carve(s, 'flower')
  assert.deepEqual(flower, { ...s, version: s.version + 1, harjo: { ...s.harjo, motif: 'flower' } })
  assert.throws(() => carve(flower, 'flower'))
  const wave = carve(flower, 'wave')
  assert.equal(wave.harjo?.motif, 'wave')
  assert.equal(carve(wave, 'plain').harjo?.motif, 'plain')
})
