import { defineConfig } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
// Workers reload this file, so keep one database per run in the environment.
const store = (process.env.PULANG_STORE ??= mkdtempSync(join(tmpdir(), 'pulang-')).replaceAll('\\', '/'))
// server.spec.ts and startup.spec.ts expect the default port. Others can run beside them on another port.
const port = Number(process.env.E2E_PORT ?? 8794)
const baseURL = 'http://127.0.0.1:' + port
const wrangler = 'node node_modules/wrangler/bin/wrangler.js'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  outputDir: process.env.E2E_PORT ? 'test-results/' + port : 'test-results',
  workers: 1,
  timeout: 240000,
  expect: { timeout: 35000 },
  use: {
    baseURL,
    viewport: { width: 1024, height: 600 },
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--no-sandbox'],
    },
  },
  webServer: {
    command: `${wrangler} d1 migrations apply pulang --local --persist-to ${store} && ${wrangler} dev --local --ip 127.0.0.1 --port ${port} --inspector-port ${port + 1000} --persist-to ${store}`,
    env: {
      XDG_CONFIG_HOME: resolve('.wrangler'),
      WRANGLER_SEND_METRICS: 'false',
      WRANGLER_LOG_PATH: '.wrangler/logs',
    },
    url: baseURL,
    timeout: 90000,
  },
})
