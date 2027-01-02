import { check } from '../home/plan.ts'
import type { Entry } from '../home/state.ts'
import { hashInput } from './codes.ts'
import type { Credentials } from './session.ts'

export type Registration = 'open' | 'invite'
// An unknown setting must not open a closed village.
export const registration = (value?: string): Registration =>
  value === undefined || value === 'open' ? 'open' : 'invite'

const all = Array.from({ length: 30 }, (_, i) => i + 1)
const held = 'SELECT plot,account FROM invites WHERE account IS NOT NULL OR expires>unixepoch()'
export type Reservation = { plot: number; account: string | null }
export const reservations = (db: D1Database) => db.prepare(held)

// Which plots this resident cannot claim, and how the land screen should open.
export function admission(mode: Registration, account: string, taken: number[], reserved: Reservation[]) {
  const own = reserved.find((r) => r.account === account)?.plot
  const entry: Entry = own ? 'invited' : mode === 'invite' ? 'invite' : 'open'
  if (own && !taken.includes(own)) return { entry, occupied: all.filter((n) => n !== own) }
  if (entry === 'invite') return { entry, occupied: all }
  return { entry, occupied: [...new Set([...taken, ...reserved.map((r) => r.plot)])] }
}

// Evaluated inside the claim update, so a reservation and a claim cannot both succeed.
export const claimable = `NOT EXISTS(SELECT 1 FROM invites WHERE plot=?1 AND account IS NOT ?2
 AND (account IS NOT NULL OR expires>unixepoch()))
 AND NOT EXISTS(SELECT 1 FROM invites WHERE account=?2 AND plot<>?1)
 AND (?3='open' OR EXISTS(SELECT 1 FROM invites WHERE account=?2 AND plot=?1))`

export async function redeem(db: D1Database, { account, writer }: Credentials, input: unknown) {
  check(typeof input === 'string' && input.length < 40, 'Periksa lagi kodenya.')
  const code = await hashInput(input)
  const person = await db
    .prepare(
      `SELECT plot,(SELECT plot FROM invites WHERE account=?1) AS invited,
 (SELECT code FROM invites WHERE account=?1) AS used FROM residents WHERE account=?1 AND writer=?2`,
    )
    .bind(account, writer)
    .first<{ plot: number | null; invited: number | null; used: string | null }>()
  check(person, 'Sesi lain aktif. Muat ulang untuk mengambil alih.')
  check(person.plot === null, 'Kamu sudah punya rumah.')
  // A lost reply may be sent again.
  if (person.used === code) return { plot: person.invited }
  check(person.invited === null, 'Kamu sudah memakai undangan lain.')
  const result = await db
    .prepare(
      `UPDATE invites SET account=?1 WHERE code=?2 AND account IS NULL AND expires>unixepoch()
 AND NOT EXISTS(SELECT 1 FROM residents WHERE residents.plot=invites.plot)
 AND NOT EXISTS(SELECT 1 FROM invites WHERE account=?1)
 AND EXISTS(SELECT 1 FROM residents WHERE account=?1 AND writer=?3 AND plot IS NULL) RETURNING plot`,
    )
    .bind(account, code, writer)
    .first<number>('plot')
  check(result, 'Undangan salah, sudah dipakai atau kedaluwarsa. Minta undangan baru ke pengelola.')
  return { plot: result }
}
