import { check } from '../home/plan.ts'
import type { Credentials } from './store.ts'

// 32 symbols without I, O, 0 and 1. Ten of them hold 50 random bits, far beyond guessing in ten minutes.
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const lifetime = 600

export async function hash(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('')
}

export async function accountOf(db: D1Database, device: string) {
  const linked = await db
    .prepare('SELECT account FROM devices WHERE device=?')
    .bind(device)
    .first<string>('account')
  return linked ?? device
}

export async function pair(db: D1Database, { account, writer }: Credentials) {
  const code = Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => alphabet[n % 32]).join('')
  const issued = await db
    .prepare(
      `INSERT INTO pairings(account,code,expires)
 SELECT account,?,unixepoch()+? FROM residents WHERE account=? AND writer=? AND plot IS NOT NULL
 ON CONFLICT(account) DO UPDATE SET code=excluded.code,expires=excluded.expires`,
    )
    .bind(await hash(code), lifetime, account, writer)
    .run()
  check(issued.meta.changes, 'Klaim kavling dulu atau muat ulang sesi ini.')
  return { code: code.slice(0, 5) + '-' + code.slice(5), seconds: lifetime }
}

// The batch is one transaction. A code works once, and never replaces a resident who owns a plot.
export async function link(db: D1Database, device: string, auth: Credentials, input: unknown) {
  check(typeof input === 'string' && input.length < 40, 'Periksa lagi kodenya.')
  const code = await hash(input.toUpperCase().replace(/[^0-9A-Z]/g, ''))
  const owned = await db
    .prepare('SELECT plot FROM residents WHERE account=? AND writer=?')
    .bind(auth.account, auth.writer)
    .first<{ plot: number | null }>()
  check(owned, 'Sesi lain aktif. Muat ulang untuk mengambil alih.')
  check(owned.plot === null, 'Perangkat ini sudah punya rumah.')
  const [linked] = await db.batch([
    db
      .prepare(
        `INSERT INTO devices(device,account)
 SELECT ?,account FROM pairings WHERE code=? AND expires>unixepoch()
 AND EXISTS(SELECT 1 FROM residents WHERE account=? AND writer=? AND plot IS NULL)
 ON CONFLICT(device) DO UPDATE SET account=excluded.account`,
      )
      .bind(device, code, auth.account, auth.writer),
    // Close the unused session so a late claim cannot take a second plot.
    db
      .prepare(
        `UPDATE residents SET writer='' WHERE account=? AND plot IS NULL
 AND EXISTS(SELECT 1 FROM devices JOIN pairings USING(account) WHERE device=? AND code=? AND expires>unixepoch())`,
      )
      .bind(auth.account, device, code),
    db.prepare('DELETE FROM pairings WHERE code=? OR expires<=unixepoch()').bind(code),
  ])
  check(linked.meta.changes, 'Kode salah atau sudah kedaluwarsa. Buat kode baru di perangkat lamamu.')
  return { linked: true }
}

// Keep only the calling device. The first device owns the account by its hash, so send it elsewhere.
export async function unlink(db: D1Database, device: string, { account, writer }: Credentials) {
  const active = 'EXISTS(SELECT 1 FROM residents WHERE account=? AND writer=?)'
  const [guard] = await db.batch([
    db.prepare(`SELECT ${active} AS ok`).bind(account, writer),
    db
      .prepare(`DELETE FROM devices WHERE account=? AND device<>? AND ${active}`)
      .bind(account, device, account, writer),
    db
      .prepare(
        `INSERT INTO devices(device,account) SELECT ?,? WHERE ?<>? AND ${active}
 ON CONFLICT(device) DO UPDATE SET account=excluded.account`,
      )
      .bind(account, await hash(crypto.randomUUID()), account, device, account, writer),
    db.prepare(`DELETE FROM pairings WHERE account=? AND ${active}`).bind(account, account, writer),
  ])
  check((guard.results[0] as { ok: number }).ok, 'Sesi lain aktif. Muat ulang untuk mengambil alih.')
  return { linked: false }
}
