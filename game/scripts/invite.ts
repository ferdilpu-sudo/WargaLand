// Village keeper tool. Runs on the keeper's machine only; the game has no admin endpoint.
import { execFileSync } from 'node:child_process'
import { parseArgs } from 'node:util'
import { newCode } from '../src/server/codes.ts'
import { address } from '../src/home/state.ts'

const usage = `Pakai:
  npm run invite -- 7 --days 14   Undangan untuk kavling 7, berlaku 14 hari
  npm run invite -- list          Daftar undangan
  npm run invite -- revoke 7      Cabut undangan yang belum dipakai mengklaim`

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { days: { type: 'string', default: '14' }, 'persist-to': { type: 'string' } },
})
function number(text: string | undefined, max: number) {
  const n = Number(text)
  if (!Number.isInteger(n) || n < 1 || n > max) {
    console.error(usage)
    process.exit(2)
  }
  return n
}
// Every value placed in SQL is a checked integer or a hexadecimal hash.
function query(sql: string): Record<string, number | null>[] {
  const args = ['d1', 'execute', 'pulang', '--local', '--json', '--command', sql]
  if (values['persist-to']) args.push('--persist-to', values['persist-to'])
  const out = execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', ...args], {
    encoding: 'utf8',
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
  })
  return JSON.parse(out.slice(out.indexOf('[')))[0].results
}
const day = (seconds: number) => new Date(seconds * 1000).toLocaleString('id-ID')

const [command, target] = positionals
if (command === 'list') {
  const rows = query(`SELECT plot,expires,expires<=unixepoch() AS late,account IS NOT NULL AS used,
 EXISTS(SELECT 1 FROM residents r WHERE r.plot=invites.plot) AS home FROM invites ORDER BY plot`)
  if (!rows.length) console.log('Belum ada undangan.')
  for (const { plot, expires, late, used, home } of rows) {
    const status = home ? 'rumah diklaim' : used ? 'kode dipakai' : late ? 'kedaluwarsa' : 'menunggu'
    console.log(`${plot} · ${address(plot!)} · ${status} · sampai ${day(expires!)}`)
  }
} else if (command === 'revoke') {
  const plot = number(target, 30)
  const rows = query(
    `DELETE FROM invites WHERE plot=${plot} AND NOT EXISTS(SELECT 1 FROM residents r WHERE r.plot=invites.plot) RETURNING plot`,
  )
  console.log(rows.length ? `Undangan ${address(plot)} dicabut.` : 'Tidak ada undangan yang bisa dicabut.')
  process.exitCode = rows.length ? 0 : 1
} else {
  const plot = number(command, 30)
  const days = number(values.days, 90)
  const { code, hashed } = await newCode()
  const rows = query(`INSERT INTO invites(plot,code,expires) SELECT ${plot},'${hashed}',unixepoch()+${days * 86400}
 WHERE NOT EXISTS(SELECT 1 FROM residents WHERE plot=${plot})
 ON CONFLICT(plot) DO UPDATE SET code=excluded.code,expires=excluded.expires
 WHERE invites.account IS NULL AND invites.expires<=unixepoch() RETURNING expires`)
  if (rows.length)
    console.log(`${address(plot)} · ${code}\nBerlaku sampai ${day(rows[0].expires!)}. Kode hanya ditampilkan sekali.`)
  else {
    console.error(`${address(plot)} sudah ditempati atau masih punya undangan. Cabut dulu undangannya.`)
    process.exitCode = 1
  }
}
