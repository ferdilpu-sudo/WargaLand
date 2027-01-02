import { Conflict } from '../home/plan.ts'
import type { Shop } from '../home/state.ts'
import { full } from '../home/warung.ts'

export const stall = (db: D1Database) =>
  db.prepare(`SELECT stock,at,(SELECT COALESCE(SUM(json_extract(state,'$.order.quantity')),0) FROM residents
 WHERE plot IS NOT NULL AND json_extract(state,'$.order.due')>unixepoch()) AS reserved FROM warung`)

export const shopFrom = (rows: unknown[]) => rows[0] as Shop

// Triggers name what they refuse. Any other database error stays an error.
export function refuse(e: unknown): never {
  if (e instanceof Error && e.message.includes('warung-penuh')) throw new Conflict(full)
  if (e instanceof Error && e.message.includes('tugas-diambil'))
    throw new Conflict('Tugas ini baru saja berubah. Periksa lagi.')
  throw e
}
