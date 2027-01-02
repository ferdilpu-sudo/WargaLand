import { expired } from './market.ts'
import { Conflict } from '../home/plan.ts'
import type { Shop } from '../home/state.ts'
import { full } from '../home/warung.ts'

export const stall = (db: D1Database, account = '') =>
  db
    .prepare(
      `SELECT stock,at,(SELECT available FROM kitchen_budget) AS kitchenSlots,
 (SELECT COALESCE(SUM(qty),0) FROM open_orders WHERE due>unixepoch()) AS reserved,
 q.token,q.expires,q.reference,m.reference AS current,m.previous,m.closes,m.spent,m.backup
 FROM warung CROSS JOIN cassava_market m LEFT JOIN stall_quotes q ON q.account=?`,
    )
    .bind(account)

export function shopFrom(rows: unknown[]): Shop {
  const { stock, at, reserved, kitchenSlots, ...quote } = rows[0] as Shop & NonNullable<Shop['quote']>
  return { stock, at, reserved, kitchenSlots, marketReference: quote.current, quote: quote.token ? quote : undefined }
}

// Triggers name what they refuse. Any other database error stays an error.
export function refuse(e: unknown): never {
  if (!(e instanceof Error)) throw e
  if (e.message.includes('friend-changed')) throw new Conflict('Ajakan tidak tersedia. Perbarui daftar atau coba besok.')
  if (e.message.includes('kitchen-full'))
    throw new Conflict('Pesanan dapur terakhir sudah diambil. Cek pesanan singkong.')
  if (e.message.includes('kitchen-expired')) throw new Conflict('Pesanan dapur sudah berakhir.')
  if (e.message.includes('table-updated'))
    throw new Conflict('Penawaran sudah berubah. Periksa meja pasar lagi.')
  if (e.message.includes('market-expired')) throw new Conflict(expired)
  if (e.message.includes('market-empty')) throw new Conflict('Stok koperasi habis. Coba bantuan di balai.')
  if (e.message.includes('market-budget')) throw new Conflict('Kuota berubah. Periksa lagi penawaran.')
  if (e.message.includes('warung-penuh')) throw new Conflict(full)
  if (e.message.includes('tugas-diambil')) throw new Conflict('Tugas ini baru saja berubah. Periksa lagi.')
  throw e
}
