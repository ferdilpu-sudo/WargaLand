import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { d1 } from './d1.ts'
import { hash, newCode } from '../src/server/codes.ts'
import { redeem, registration, type Registration } from '../src/server/invites.ts'
import { current, enter, execute, village } from '../src/server/store.ts'

function setup(mode: Registration) {
  const { db, sqlite } = d1()
  return {
    db,
    sqlite,
    async invite(plot: number, seconds = 600) {
      const { code, hashed } = await newCode()
      sqlite.prepare('INSERT INTO invites(plot,code,expires) VALUES(?,?,unixepoch()+?)').run(plot, hashed, seconds)
      return code
    },
    async join(name: string) {
      const writer = randomUUID()
      const snapshot = await enter(db, name, writer, mode)
      const auth = { account: snapshot.account, writer }
      const claim = (plot: number) =>
        execute(db, auth, { action: 'claim', value: plot, id: randomUUID(), version: 0 }, mode)
      return { auth, snapshot, claim, use: (code: unknown) => redeem(db, auth, code) }
    },
  }
}

test('an invited village admits only the invited resident, on the reserved plot', async () => {
  const { db, invite, join } = setup('invite')
  const code = await invite(7)
  const ayu = await join('ayu')
  assert.equal(ayu.snapshot.entry, 'invite')
  assert.equal(ayu.snapshot.occupied.length, 30)
  await assert.rejects(ayu.claim(7))
  await assert.rejects(ayu.claim(8))
  assert.deepEqual(await ayu.use(code.toLowerCase()), { plot: 7 })
  // A repeated request after a lost reply is harmless.
  assert.deepEqual(await ayu.use(code), { plot: 7 })
  const view = await village(db, 'ayu', 'invite')
  assert.equal(view.entry, 'invited')
  assert.deepEqual([view.occupied.length, view.occupied.includes(7)], [29, false])
  const bimo = await join('bimo')
  await assert.rejects(bimo.use(code), /sudah dipakai/)
  await assert.rejects(bimo.claim(7))
  await assert.rejects(ayu.claim(8))
  assert.equal((await ayu.claim(7)).plot, 7)
  await assert.rejects(ayu.use(await invite(9)), /sudah punya rumah/)
  // The rest of the introduction does not depend on the invite.
  const next = await execute(db, ayu.auth, { action: 'skip', id: randomUUID(), version: 1 }, 'invite')
  assert.equal(next.stage, 'bed')
})

test('an open village keeps reserved plots until they expire', async () => {
  const { db, sqlite, invite, join } = setup('open')
  await invite(3)
  const code = await invite(4)
  const citra = await join('citra')
  assert.equal(citra.snapshot.entry, 'open')
  assert.deepEqual(citra.snapshot.occupied, [3, 4])
  await assert.rejects(citra.claim(3), /tidak tersedia/)
  const dewa = await join('dewa')
  await dewa.use(code)
  await assert.rejects(dewa.claim(5))
  await assert.rejects(dewa.use(await invite(6)), /undangan lain/)
  sqlite.exec('UPDATE invites SET expires=unixepoch()-1')
  // A redeemed invite stays reserved. An unused one returns to the village.
  assert.deepEqual((await village(db, 'citra', 'open')).occupied, [4])
  assert.equal((await citra.claim(3)).plot, 3)
  assert.equal((await dewa.claim(4)).plot, 4)
})

test('expired, malformed and stale-session invites change nothing', async () => {
  const { db, sqlite, invite, join } = setup('invite')
  const expired = await invite(5, -1)
  const eka = await join('eka')
  for (const bad of [expired, 'AAAAA-AAAAA', '', null, 7, 'A'.repeat(99)]) await assert.rejects(eka.use(bad))
  const code = await invite(6)
  const later = await join('eka')
  await assert.rejects(eka.use(code), /Sesi lain/)
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM invites WHERE account IS NOT NULL').get()?.n, 0)
  assert.equal((await current(db, later.auth)).plot, null)
  assert.ok(!JSON.stringify(sqlite.prepare('SELECT * FROM invites').all()).includes(code.replace('-', '')))
  assert.equal(sqlite.prepare('SELECT code FROM invites WHERE plot=6').get()?.code, await hash(code.replace('-', '')))
})

test('residents from before invites keep their home, and a misspelled setting stays closed', async () => {
  const { db, join } = setup('open')
  const lama = await join('lama')
  await lama.claim(12)
  const again = await enter(db, 'lama', randomUUID(), 'invite')
  assert.equal(again.state.plot, 12)
  assert.equal(registration(undefined), 'open')
  assert.equal(registration('open'), 'open')
  for (const value of ['invite', 'Open', '', 'tutup']) assert.equal(registration(value), 'invite')
})
