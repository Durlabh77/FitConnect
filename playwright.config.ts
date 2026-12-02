import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  reporter: [['list'], ['html', { open: 'never' }]],
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } },
    },
    {
      name: 'mobile',
      use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 800 } },
    },
  ],
  webServer: [
    {
      command: 'node scripts/e2e-places.mjs',
      url: 'http://127.0.0.1:4102/health/live',
      reuseExistingServer: false,
      timeout: 60000,
    },
    {
      command: 'node scripts/e2e-web.mjs --places',
      url: 'http://127.0.0.1:4177',
      reuseExistingServer: false,
      timeout: 60000,
    },
    {
      command: 'node scripts/e2e-web.mjs --unavailable',
      url: 'http://127.0.0.1:4176',
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'node scripts/e2e-api.mjs',
      url: 'http://127.0.0.1:4100/health/ready',
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'node scripts/e2e-web.mjs',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'node scripts/e2e-api.mjs --offline',
      url: 'http://127.0.0.1:4101/health/live',
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'node scripts/e2e-web.mjs --offline',
      url: 'http://127.0.0.1:4174',
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'node scripts/e2e-web.mjs --production',
      url: 'http://127.0.0.1:4175',
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
