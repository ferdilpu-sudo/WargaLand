import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { d1 } from './d1.ts'
import { start } from '../src/home/state.ts'
import { current, enter, execute, village } from '../src/server/store.ts'

async function market(stock: number) {
  const { db, sqlite } = d1()
  async function player(plot: number) {
    const writer = randomUUID()
    const { account } = await enter(db, 'player' + plot, writer, 'open')
    const state = {
      ...start(),
      version: 1,
      plot,
      stage: 'home',
      spawn: true,
      goal: 'kebun',
      bag: 6,
      balance: 10000,
      supplied: 1,
    }
    sqlite
      .prepare(
        "UPDATE residents SET plot=?,version=1,state=?,command='{}',request_id='setup' WHERE account=?",
      )
      .run(plot, JSON.stringify(state), account)
    const auth = { account, writer }
    return {
      read: () => current(db, auth),
      quote: async () => (await village(db, account, 'open')).shop.quote!,
      act: (action: string, value: unknown, version = 1, id: string = randomUUID()) =>
        execute(db, auth, { id, action, version, value }, 'open'),
    }
  }
  const a = await player(1),
    b = await player(2)
  sqlite.prepare('UPDATE warung SET stock=?,at=unixepoch()').run(stock)
  const stall = async () => (await village(db, 'player1', 'open')).shop
  return { a, b, sqlite, stall }
}

test('only one buyer pays for the last unit, replay remains valid after quote expiry', async () => {
  const { a, b, stall, sqlite } = await market(1)
  const clients = [a, b]
  const requests = await Promise.all(clients.map(async (c) => ({ token: (await c.quote()).token })))
  const id = randomUUID()
  const results = await Promise.allSettled(clients.map((c, i) => c.act('buy', requests[i], 1, id)))
  const winner = results.findIndex((r) => r.status === 'fulfilled')
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  const saved = await clients[winner].read(),
    other = await clients[1 - winner].read()
  assert.deepEqual(
    [saved.balance, saved.bag, other.balance, other.bag, other.version],
    [5600, 7, 10000, 6, 1],
  )
  assert.equal((await stall()).stock, 0)
  sqlite.exec('UPDATE stall_quotes SET expires=0')
  assert.deepEqual(await clients[winner].act('buy', requests[winner], 1, id), saved)
  assert.equal(sqlite.prepare('SELECT count(*) n FROM receipts WHERE request_id=?').get(id)?.n, 1)
})
test('one final contract reserves its price, budget and space across a price change', async () => {
  const { a, b, stall, sqlite } = await market(25)
  const clients = [a, b]
  const results = await Promise.allSettled(
    clients.map(async (c) => c.act('accept', { token: (await c.quote()).token })),
  )
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  const winner = clients[results.findIndex((r) => r.status === 'fulfilled')]
  assert.equal((await stall()).reserved, 5)
  sqlite.exec('UPDATE cassava_market SET closes=unixepoch(); UPDATE stall_quotes SET expires=0')
  const next = await winner.quote()
  assert.equal(next.current, 3600)
  const done = await winner.act('deliver', null, 2)
  assert.deepEqual([done.balance, done.bag, done.orders], [28000, 1, 1])
  await assert.rejects(winner.act('deliver', null, 3))
  assert.equal((await stall()).stock, 30)
})
test('quotes are account bound and lock the old reference until expiry', async () => {
  const { a, b, sqlite } = await market(0)
  const { token } = await a.quote()
  await assert.rejects(b.act('buy', { token }))
  await assert.rejects(a.act('supply', 1))
  sqlite.exec('UPDATE cassava_market SET closes=unixepoch()')
  const locked = await a.quote()
  assert.deepEqual([locked.token, locked.reference, locked.current], [token, 4000, 4400])
  const sold = await a.act('supply', { token, quantity: 1, price: 99999 })
  assert.equal(sold.balance, 13600)
  sqlite.exec('UPDATE stall_quotes SET expires=0')
  await assert.rejects(a.act('supply', { token, quantity: 1 }, 2), /berakhir/)
  const next = await a.quote()
  assert.notEqual(next.token, token)
  const again = await a.act('supply', { token: next.token, quantity: 1 }, 2)
  assert.equal(again.balance, 17560)
})
test('funded quota cannot be spent twice, fallback is limited and separate', async () => {
  const { a, b, sqlite, stall } = await market(2)
  const ta = (await a.quote()).token,
    tb = (await b.quote()).token
  await assert.rejects(a.act('backup', { token: ta }))
  sqlite.exec('UPDATE cassava_market SET spent=25,backup=4')
  await a.act('accept', { token: ta })
  await assert.rejects(b.act('supply', { token: tb, quantity: 1 }), /Kuota/)
  const sale = await b.act('backup', { token: tb })
  assert.deepEqual([sale.balance, sale.bag, (await stall()).stock], [12800, 5, 2])
  await assert.rejects(b.act('backup', { token: tb }, 2), /Kuota/)
  await a.act('release', null, 2)
  await b.act('supply', { token: tb, quantity: 5 }, 2)
  assert.equal((await b.quote()).spent, 30)
})
test('insufficient funds and overlong gaps do not bypass caps', async () => {
  const { a, sqlite, stall } = await market(3)
  const { token } = await a.quote()
  await a.act('buy', { token })
  await a.act('buy', { token }, 2)
  await assert.rejects(a.act('buy', { token }, 3), /Saldo/)
  assert.equal((await stall()).stock, 1)
  sqlite.exec(
    'UPDATE cassava_market SET closes=unixepoch()-1800*200; UPDATE warung SET at=unixepoch()-1800*201',
  )
  const q = await a.quote()
  assert.equal(q.current, 5600)
  assert.equal(q.previous, 5600)
})
