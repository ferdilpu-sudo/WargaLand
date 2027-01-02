import { Conflict } from '../home/plan.ts'
import type { Shop } from '../home/state.ts'
import { full } from '../home/warung.ts'

export const stall = (db: D1Database) =>
  db.prepare(`SELECT stock,at,(SELECT COALESCE(SUM(json_extract(state,'$.order.quantity')),0) FROM residents
 WHERE plot IS NOT NULL AND json_extract(state,'$.order.due')>unixepoch()) AS reserved FROM warung`)

export const shopFrom = (rows: unknown[]) => rows[0] as Shop

// The trigger names a full stall. Any other database error stays an error.
export function refuseFull(e: unknown): never {
  if (e instanceof Error && e.message.includes('warung-penuh')) throw new Conflict(full)
  throw e
}
