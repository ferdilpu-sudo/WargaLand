import { friends } from './friends.ts'
import { closedMemories, type SharedEvents } from '../home/board.ts'
import { fairWindow } from '../home/fair.ts'
import { isCatering } from '../home/catering.ts'
import { settleAgenda } from '../home/kitchen.ts'
import { refreshMarket, offer, terms } from './market.ts'
import { check, Conflict } from '../home/plan.ts'
import { now } from '../home/clock.ts'
import type { Credentials } from './session.ts'
import { start, type State, type Memory, type Command, type Offer } from '../home/state.ts'
import { visibleWorks, projectsFrom, readProject } from './works.ts'
import { projectPlot } from '../home/terrace.ts'
import { refuse, shopFrom, stall } from './shop.ts'
import { apply } from '../home/transition.ts'
import { admission, claimable, reservations, type Registration, type Reservation } from './invites.ts'
type RequestAction = Command & { id: string; version: number }
type Receipt = { command: string; result: string }

const plots = (db: D1Database, viewer: string) => db.prepare(`SELECT plot,
  CASE WHEN account<>COALESCE((SELECT account FROM devices WHERE device=?1),?1)
    THEN json_extract(state,'$.community.start') END AS helpedAt,
  CASE WHEN EXISTS (
    SELECT 1 FROM residents AS reader WHERE reader.plot IS NOT NULL
    AND reader.account=COALESCE((SELECT account FROM devices WHERE device=?1),?1)
  ) THEN 1 END AS canRead,
  CASE WHEN json_extract(state,'$.fair.shared')=1 THEN json_extract(state,'$.fair.start') END AS sharedStart,
  CASE WHEN json_extract(state,'$.festival.shared')=1 THEN json_extract(state,'$.festival.start') END AS festivalStart,
  CASE WHEN json_extract(state,'$.contest.shared')=1 THEN json_extract(state,'$.contest.start') END AS contestStart,
  CASE WHEN json_extract(state,'$.community.shared')=1 THEN json_extract(state,'$.community.start') END AS communityStart
  FROM residents WHERE plot IS NOT NULL`).bind(viewer)

// Only the aggregate leaves the server. The client adds its own latest receipt.
function tally(rows: { plot: number; helpedAt?: number | null }[]) {
  const { start } = fairWindow(now())
  return { start, others: rows.filter(row => row.helpedAt === start).length }
}

type BoardRow = SharedEvents & { canRead?: number }

function memories(rows: BoardRow[], at: number): Memory[] {
  return rows.flatMap(row => row.canRead ? closedMemories(row, at) : [])
}

// Resolve a linked device inside the insert, so a revoked device cannot slip into the old account.
export async function enter(db: D1Database, device: string, writer: string, mode: Registration) {
  const session = db
    .prepare(
      `INSERT INTO residents(account,writer,state) VALUES(COALESCE((SELECT account FROM devices WHERE device=?1),?1),?2,?3)
 ON CONFLICT(account) DO UPDATE SET writer=excluded.writer RETURNING account,state`,
    )
    .bind(device, writer, JSON.stringify(start()))
  // Issue the session and read the address list in one D1 transaction.
  const [owner, addresses, reserved, shop] = await db.batch<{ account: string; state: string; plot: number }>(
    [session, plots(db, device), reservations(db), stall(db)],
  )
  const { account } = owner.results[0]
  const taken = addresses.results.map((row) => row.plot)
  const works = await visibleWorks(db, account).all()
  return {
    account,
    now: now(),
    peers: await friends(db, account),
    memories: memories(addresses.results, now()),
    tally: tally(addresses.results),
    shop: shopFrom(shop.results),
    projects: projectsFrom(works.results),
    state: settleAgenda(JSON.parse(owner.results[0].state), now()),
    ...admission(mode, account, taken, reserved.results as Reservation[]),
  }
}
export async function current(db: D1Database, { account, writer }: Credentials): Promise<State> {
  const record = await db
    .prepare('SELECT state FROM residents WHERE account=? AND writer=?')
    .bind(account, writer)
    .first<string>('state')
  check(record, 'Sesi lain aktif. Muat ulang untuk mengambil alih.')
  return settleAgenda(JSON.parse(record), now())
}
export async function village(db: D1Database, account: string, mode: Registration, renew = false) {
  await refreshMarket(db)
  // Publish due offers even if their owners never reconnect. Persist only the
  // deterministic time projection, without firing command/version triggers.
  const at = now()
  const due = await db
    .prepare(
      `SELECT account,state FROM residents
    WHERE json_extract(state,'$.batch.auto.due') <= ?
    AND json_extract(state,'$.batch.auto.stopped') IS NULL
    AND coalesce(json_extract(state,'$.batch.result'),'held')='held'`,
    )
    .bind(at)
    .all<{ account: string; state: string }>()
  if (due.results.length)
    await db.batch(
      due.results.map((row) =>
        db
          .prepare('UPDATE residents SET state=? WHERE account=? AND state=?')
          .bind(JSON.stringify(settleAgenda(JSON.parse(row.state), at)), row.account, row.state),
      ),
    )
  const [addresses, reserved, , shop, works, tables] = await db.batch<Reservation>([
    plots(db, account),
    reservations(db),
    offer(db, account, renew),
    stall(db, account),
    visibleWorks(db, account),
    db.prepare(`SELECT plot,unit,quantity,ticket,json_extract(state,'$.homeStall') AS homeStall
      FROM chip_tables JOIN residents USING(plot) ORDER BY plot`),
  ])
  const taken = addresses.results.map((r) => r.plot)
  return {
    now: now(),
    peers: await friends(db, account),
    memories: memories(addresses.results, now()),
    tally: tally(addresses.results),
    shop: {
      ...shopFrom(shop.results),
      tables: (tables.results as unknown as Offer[]).map<Offer>(({ homeStall, ...offer }) =>
        homeStall ? { ...offer, homeStall: true } : offer,
      ),
    },
    projects: projectsFrom(works.results),
    ...admission(mode, account, taken, reserved.results),
  }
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
export async function execute(db: D1Database, auth: Credentials, req: RequestAction, mode: Registration) {
  const { account, writer } = auth
  const { action, value, version, id } = req
  const command = JSON.stringify([version, action, value])
  const state = await current(db, auth)
  const prior = await receipt(db, account, id, command)
  if (prior) return prior
  check(version === state.version, 'Progres berubah. Periksa lagi.')
  const project = await readProject(db, account, projectPlot(state, req))
  const deal = await terms(db, account, req)
  const next = apply(state, { action, value: deal.value }, now(), project, deal.reference)
  // Fail closed on a database that has not installed the seller settlement trigger.
  const settlement = isCatering(action)
    ? "AND EXISTS (SELECT 1 FROM sqlite_master WHERE type='trigger' AND name='settle_kitchen')"
    : action === 'buyChips'
      ? "AND EXISTS (SELECT 1 FROM sqlite_master WHERE type='trigger' AND name='pay_chip_seller')"
      : ''
  const updated = await db
    .prepare(
      `UPDATE residents SET state=?4,version=version+1,plot=?1,request_id=?5,command=?6
 WHERE account=?2 AND writer=?7 AND version=?8
 AND NOT EXISTS (SELECT 1 FROM residents WHERE plot=?1 AND account<>?2)
 AND (?9 OR (${claimable})) ${settlement}`,
    )
    .bind(
      next.plot,
      account,
      mode,
      JSON.stringify(next),
      id,
      command,
      writer,
      version,
      action === 'claim' ? 0 : 1,
    )
    .run()
    .catch(refuse)
  if (updated.meta.changes) return next
  const retry = await receipt(db, account, id, command)
  if (retry) return retry
  throw new Conflict(
    action === 'claim'
      ? 'Kavling tidak tersedia untukmu. Periksa lagi pilihannya.'
      : 'Progres berubah. Periksa lagi.',
  )
}
