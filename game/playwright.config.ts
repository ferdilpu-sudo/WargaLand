import { defineConfig } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const store = mkdtempSync(join(tmpdir(), 'pulang-'))
const baseURL = 'http://127.0.0.1:8794'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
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
    command: `npm run migrate -- --persist-to ${store} && PORT=8794 npm run dev -- --persist-to ${store}`,
    url: baseURL,
    timeout: 90000,
  },
})
