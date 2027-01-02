import { check } from '../home/plan.ts'
import { price, type Command } from '../home/state.ts'
import { referencePrice } from '../home/market.ts'
import { capacity, isTrade, settle } from '../home/warung.ts'

const period = 1800
type Closing = { reference: number; closes: number; spent: number; stock: number; at: number; orders: string }
const observation = `SELECT unixepoch() AS clock,reference, closes, spent, stock, at,
 (SELECT json_group_array(json_object('qty',qty,'due',due)) FROM open_orders WHERE due>closes) AS orders
 FROM cassava_market CROSS JOIN warung WHERE closes<=unixepoch()`

// No trade can commit past closes. Roll inactive periods forward on the first read/write.
function advance(row: Closing, at: number) {
  const orders = JSON.parse(row.orders) as { qty: number; due: number }[]
  let { reference, closes, spent } = row
  let previous = reference
  while (closes <= at) {
    const reserved = orders.reduce((n, o) => n + (o.due > closes ? o.qty : 0), 0)
    const { stock } = settle({ ...row, reserved }, closes)
    const demand = Math.max(0, capacity - reserved - Math.max(stock, spent))
    previous = reference
    reference = referencePrice(price, previous, demand, stock)
    spent = 0
    closes += period
    if (!reserved && !stock && previous === reference && reference === price * 1.4) {
      closes += Math.max(0, Math.ceil((at + 1 - closes) / period)) * period
    }
  }
  return { reference, previous, closes }
}
export async function refreshMarket(db: D1Database) {
  const row = await db.prepare(observation).first<Closing & { clock: number }>()
  if (!row) return
  const next = advance(row, row.clock)
  await db
    .prepare('UPDATE cassava_market SET reference=?,previous=?,closes=?,spent=0,backup=0 WHERE closes=?')
    .bind(next.reference, next.previous, next.closes, row.closes)
    .run()
}

export function offer(db: D1Database, account: string, renew: boolean) {
  return db
    .prepare(
      `INSERT INTO stall_quotes(account,token,reference,expires)
 SELECT ?1,?2,reference,unixepoch()+30 FROM cassava_market WHERE id=1 AND EXISTS(SELECT 1 FROM residents WHERE account=?1)
 ON CONFLICT(account) DO UPDATE SET token=excluded.token,reference=excluded.reference,expires=excluded.expires
 WHERE stall_quotes.expires<=unixepoch() OR (?3=1 AND stall_quotes.reference=excluded.reference)`,
    )
    .bind(account, crypto.randomUUID(), renew ? 1 : 0)
}
export const expired = 'Penawaran atau pesanan berakhir. Periksa harga dan konfirmasi lagi.'
export async function terms(db: D1Database, account: string, command: Command) {
  const { action, value } = command
  if (action === 'makeAndList' || (action === 'scheduleChain' && (value as { unit?: unknown } | null)?.unit !== null)) {
    await refreshMarket(db)
    const reference = await db.prepare('SELECT reference FROM cassava_market WHERE id=1').first<number>('reference')
    check(reference)
    return { value, reference }
  }
  if (!isTrade(action)) return { value }
  await refreshMarket(db)
  if (action === 'deliver' || action === 'release') return { value }
  const request = value as { token: string; quantity?: number }
  check(typeof request?.token === 'string', expired)
  const reference = await db
    .prepare('SELECT reference FROM stall_quotes WHERE account=? AND token=? AND expires>unixepoch()')
    .bind(account, request.token)
    .first<number>('reference')
  check(reference, expired)
  return { reference, value: request.quantity }
}
