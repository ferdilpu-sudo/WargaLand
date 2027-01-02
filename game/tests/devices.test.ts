import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { accountOf, link, pair, unlink } from '../src/server/devices.ts'
import { current, enter, execute } from '../src/server/store.ts'

// The part of D1 used by the store, on an in-memory database with the real migrations.
function d1() {
  const sqlite = new DatabaseSync(':memory:')
  for (const file of ['0001_pulang', '0002_devices']) sqlite.exec(readFileSync(`migrations/${file}.sql`, 'utf8'))
  const prepare = (sql: string, values: SQLInputValue[] = []) => {
    const execute = () => {
      const statement = sqlite.prepare(sql)
      if (/^\s*SELECT|RETURNING/.test(sql)) return { results: statement.all(...values), meta: { changes: 0 } }
      return { results: [], meta: { changes: Number(statement.run(...values).changes) } }
    }
    return {
      bind: (...next: SQLInputValue[]) => prepare(sql, next),
      run: async () => execute(),
      all: async () => execute(),
      first: async (column?: string) => {
        const row = execute().results[0]
        return row ? (column ? row[column] : row) : null
      },
      execute,
    }
  }
  const batch = async (list: ReturnType<typeof prepare>[]) => {
    sqlite.exec('BEGIN')
    try {
      const results = list.map((s) => s.execute())
      sqlite.exec('COMMIT')
      return results
    } catch (e) {
      sqlite.exec('ROLLBACK')
      throw e
    }
  }
  return { sqlite, db: { prepare, batch } as unknown as D1Database }
}
async function join(db: D1Database, device: string) {
  const writer = randomUUID()
  const { account } = await enter(db, device, writer)
  return { account, writer }
}
async function owner(db: D1Database, device: string, plot: number) {
  const auth = await join(db, device)
  await execute(db, auth, { action: 'claim', value: plot, id: randomUUID(), version: 0 })
  return auth
}

test('a code moves one new device to the same resident and works once', async () => {
  const { db, sqlite } = d1()
  const phone = await owner(db, 'phone', 7)
  const { code } = await pair(db, phone)
  assert.match(code, /^[2-9A-HJ-NP-Z]{5}-[2-9A-HJ-NP-Z]{5}$/)
  assert.ok(!JSON.stringify(sqlite.prepare('SELECT * FROM pairings').all()).includes(code.replace('-', '')))
  const fresh = await join(db, 'laptop')
  await link(db, 'laptop', fresh, ' ' + code.toLowerCase().replace('-', ' '))
  // The session opened before linking can no longer claim a second plot.
  await assert.rejects(execute(db, fresh, { action: 'claim', value: 8, id: randomUUID(), version: 0 }))
  const laptop = await join(db, 'laptop')
  assert.equal(laptop.account, 'phone')
  assert.equal((await current(db, laptop)).plot, 7)
  await assert.rejects(current(db, phone))
  await assert.rejects(link(db, 'tablet', await join(db, 'tablet'), code), /Kode salah/)
})

test('expired, replaced and wrong codes change nothing', async () => {
  const { db, sqlite } = d1()
  const phone = await owner(db, 'phone', 7)
  const first = await pair(db, phone)
  const second = await pair(db, phone)
  const laptop = await join(db, 'laptop')
  for (const bad of [first.code, 'AAAAA-AAAAA', '', null, { code: 1 }, 'A'.repeat(500)])
    await assert.rejects(link(db, 'laptop', laptop, bad))
  sqlite.exec('UPDATE pairings SET expires=unixepoch()-1')
  await assert.rejects(link(db, 'laptop', laptop, second.code), /kedaluwarsa/)
  assert.equal(await accountOf(db, 'laptop'), 'laptop')
  assert.equal((await current(db, laptop)).plot, null)
})

test('a resident with a home is never replaced and keeps the code usable elsewhere', async () => {
  const { db } = d1()
  const { code } = await pair(db, await owner(db, 'phone', 7))
  const neighbour = await owner(db, 'neighbour', 8)
  await assert.rejects(link(db, 'neighbour', neighbour, code), /sudah punya rumah/)
  assert.equal((await current(db, neighbour)).plot, 8)
  await link(db, 'tablet', await join(db, 'tablet'), code)
  assert.equal(await accountOf(db, 'tablet'), 'phone')
})

test('only an active owner session can issue codes or remove devices', async () => {
  const { db } = d1()
  await assert.rejects(pair(db, await join(db, 'visitor')))
  const old = await owner(db, 'phone', 7)
  const active = await join(db, 'phone')
  await assert.rejects(pair(db, old))
  await assert.rejects(unlink(db, 'phone', old))
  assert.equal((await current(db, active)).plot, 7)
})

test('a linked device can remove the lost first device, which cannot return without a new code', async () => {
  const { db } = d1()
  const { code } = await pair(db, await owner(db, 'phone', 7))
  await link(db, 'laptop', await join(db, 'laptop'), code)
  const laptop = await join(db, 'laptop')
  const pending = await pair(db, laptop)
  await unlink(db, 'laptop', laptop)
  const phone = await join(db, 'phone')
  assert.notEqual(phone.account, 'phone')
  assert.equal((await current(db, phone)).plot, null)
  assert.equal((await current(db, laptop)).plot, 7)
  await assert.rejects(link(db, 'phone', phone, pending.code))
  await link(db, 'phone', phone, (await pair(db, laptop)).code)
  assert.equal((await current(db, await join(db, 'phone'))).plot, 7)
  // The first device can also remove the linked one.
  const owned = await join(db, 'phone')
  await unlink(db, 'phone', owned)
  assert.equal((await current(db, await join(db, 'laptop'))).plot, null)
  assert.equal((await current(db, owned)).plot, 7)
})
