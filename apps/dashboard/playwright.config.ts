import { defineConfig, devices } from '@playwright/test';

// Each server holds its own in-memory mock store, so each worker gets its own server: parallel workers never see each
// other's data. E2E_SERVERS sets both (default 1). Worker processes load this file with TEST_PARALLEL_INDEX set.
const base = Number(process.env.PORT ?? 3001);
const servers = Math.max(1, Number(process.env.E2E_SERVERS ?? 1));
const port = base + (Number(process.env.TEST_PARALLEL_INDEX ?? 0) % servers);
if (process.env.TEST_PARALLEL_INDEX !== undefined) process.env.PORT = String(port); // the specs build cookie URLs from PORT

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  workers: servers,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${port}`, viewport: { width: 1440, height: 973 }, locale: 'ar-SA' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 973 } } }],
  webServer: Array.from({ length: servers }, (_, i) => ({
    command: `pnpm start -p ${base + i}`,
    url: `http://localhost:${base + i}/login`,
    reuseExistingServer: !process.env.CI,
    env: { DASHBOARD_API_MOCK: '1' }, // needs a test build: DASHBOARD_TEST_BUILD=1 pnpm build
  })),
});
