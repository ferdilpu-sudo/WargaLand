import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
const store = mkdtempSync(join(tmpdir(), 'village-'))
const origin = 'http://127.0.0.1:8796'
if (await fetch(origin).catch(() => null)) throw Error('Port 8796 busy')
execFileSync('npm', ['run', 'migrate', '--', '--persist-to', store])
const server = spawn('npm', ['run', 'dev', '--', '--persist-to', store], {
  detached: true,
  env: { ...process.env, PORT: '8796' },
})
server.stderr.pipe(process.stderr)
server.stdout.resume()
try {
  for (let i = 0; i < 90; i++) {
    await wait(500)
    if (server.exitCode !== null || i === 89) throw Error('Wrangler failed')
    if ((await fetch(origin).catch(() => null))?.ok) break
  }
  const bench = spawn(process.execPath, ['scripts/benchmark.mjs', ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: { ...process.env, BASE_URL: origin, ACTIVE: '1' },
  })
  process.exitCode = (await once(bench, 'exit'))[0] ?? 1
} finally {
  if (server.exitCode === null) process.kill(-server.pid, 'SIGTERM')
}
