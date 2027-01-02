import assert from 'node:assert/strict'
import { test } from 'node:test'
import { start } from '../src/home/state.ts'
import { friends } from '../src/server/friends.ts'
import { execute } from '../src/server/store.ts'
import { d1 } from './d1.ts'

function setup() {
  const { sqlite, db } = d1()
  function player(plot: number) {
    const account = 'home' + plot
    const state = { ...start(), plot, stage: 'home', spawn: true }
    sqlite.prepare('INSERT INTO residents(account,writer,plot,state) VALUES (?,?,?,?)')
      .run(account, account, plot, JSON.stringify(state))
    const send = (version: number, value: unknown, action = 'friend', id = crypto.randomUUID()) =>
      execute(db, { account, writer: account }, { version, action, value, id }, 'open')
    return { send, list: () => friends(db, account) }
  }
  return { a: player(1), b: player(2), c: player(3), sqlite }
}

test('a friendship requires consent on a current invitation and survives retries privately', async () => {
  const { a, b, c } = setup()
  const value = { op: 'ask', plot: 2 }
  const id = crypto.randomUUID()
  await a.send(0, value, 'friend', id)
  await a.send(0, value, 'friend', id)
  assert.equal((await b.list())[0].status, 'incoming')
  assert.equal((await a.list())[0].status, 'outgoing')
  await assert.rejects(a.send(1, { op: 'accept', plot: 2, ticket: 1 }))
  await assert.rejects(b.send(0, { op: 'accept', plot: 1, ticket: 2 }))
  await b.send(0, { op: 'accept', plot: 1, ticket: 1 })
  assert.equal((await b.list())[0].status, 'friend')
  assert.equal((await a.list())[0].status, 'friend')
  assert.ok((await c.list()).every(p => p.status === 'free'))
  await b.send(1, { op: 'report', plot: 1 })
  assert.equal((await b.list())[0].status, 'blocked')
  assert.equal((await a.list())[0].status, 'free')
  await assert.rejects(b.send(2, { op: 'ask', plot: 1 }))
})

test('paused invitations, private rejection, cooldown, blocks and stale requests', async () => {
  const { a, b, sqlite } = setup()
  const ask = { op: 'ask', plot: 2 }
  await assert.rejects(a.send(0, { op: 'ask', plot: 1 }))
  await assert.rejects(a.send(0, { op: 'ask', plot: 4 }))
  await a.send(0, ask)
  await b.send(0, false, 'invites')
  sqlite.exec('DELETE FROM friend_wait')
  await assert.rejects(a.send(1, ask))
  await b.send(1, true, 'invites')
  await a.send(1, ask)
  await assert.rejects(b.send(2, { op: 'accept', plot: 1, ticket: 1 }))
  await b.send(2, { op: 'remove', plot: 1, ticket: 2 })
  await assert.rejects(a.send(2, ask))
  await b.send(3, { op: 'block', plot: 1 })
  sqlite.exec('DELETE FROM friend_wait')
  await assert.rejects(a.send(2, ask))
  await b.send(4, { op: 'unblock', plot: 1 })
  await a.send(2, ask)
})
