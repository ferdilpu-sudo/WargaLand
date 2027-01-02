import { check, Conflict } from '../home/plan.ts'
import { start, type State, type Command } from '../home/state.ts'
import { apply } from '../home/transition.ts'
export type Credentials = { account: string; writer: string }
type RequestAction = Command & { id: string; version: number }
type Receipt = { command: string; result: string }

const plots = 'SELECT plot FROM residents WHERE plot IS NOT NULL'
// Resolve a linked device inside the insert, so a revoked device cannot slip into the old account.
export async function enter(db: D1Database, device: string, writer: string) {
  const session = db
    .prepare(
      `INSERT INTO residents(account,writer,state) VALUES(COALESCE((SELECT account FROM devices WHERE device=?1),?1),?2,?3)
 ON CONFLICT(account) DO UPDATE SET writer=excluded.writer RETURNING account,state`,
    )
    .bind(device, writer, JSON.stringify(start()))
  // Issue the session and read the address list in one D1 transaction.
  const [owner, addresses] = await db.batch<{ account: string; state: string; plot: number }>([session, db.prepare(plots)])
  return {
    account: owner.results[0].account,
    state: JSON.parse(owner.results[0].state) as State,
    occupied: addresses.results.map((row) => row.plot),
  }
}
export async function current(db: D1Database, { account, writer }: Credentials): Promise<State> {
  const record = await db
    .prepare('SELECT state FROM residents WHERE account=? AND writer=?')
    .bind(account, writer)
    .first<string>('state')
  check(record, 'Sesi lain aktif. Muat ulang untuk mengambil alih.')
  return JSON.parse(record)
}
export async function occupied(db: D1Database) {
  const rows = await db.prepare(plots).all<{ plot: number }>()
  return rows.results.map((r) => r.plot)
}
async function receipt(db: D1Database, owner: string, id: string, command: string): Promise<State | null> {
  const old = await db
    .prepare('SELECT command,result FROM receipts WHERE account=? AND request_id=?')
    .bind(owner, id)
    .first<Receipt>()
  if (!old) return null
  check(old.command === command, 'ID tindakan telah dipakai.')
  return JSON.parse(old.result)
}
// Single compare-and-swap. The unique plot constraint and trigger share its transaction.
export async function execute(db: D1Database, auth: Credentials, req: RequestAction) {
  const { account, writer } = auth
  const { action, value, version, id } = req
  const command = JSON.stringify([version, action, value])
  const state = await current(db, auth)
  const prior = await receipt(db, account, id, command)
  if (prior) return prior
  check(version === state.version, 'Progres berubah. Periksa lagi.')
  const next = apply(state, { action, value })
  const updated = await db
    .prepare(
      `UPDATE residents SET state=?,version=version+1,plot=?,request_id=?,command=?
 WHERE account=? AND writer=? AND version=?
 AND NOT EXISTS (SELECT 1 FROM residents WHERE plot=? AND account<>?)`,
    )
    .bind(JSON.stringify(next), next.plot, id, command, account, writer, version, next.plot, account)
    .run()
  if (updated.meta.changes) return next
  const retry = await receipt(db, account, id, command)
  if (retry) return retry
  throw new Conflict(
    action === 'claim' ? 'Kavling sudah diambil. Pilih yang lain.' : 'Progres berubah. Periksa lagi.',
  )
}
