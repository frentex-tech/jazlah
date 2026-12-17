import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  snapshotPathTemplate: "{testDir}/reference/screens/{arg}{ext}",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:3002",
    timezoneId: "Asia/Riyadh",
    reducedMotion: "reduce",
  },
  webServer: {
    command: "HOSTNAME=127.0.0.1 PORT=3002 node scripts/standalone.mjs",
    port: 3002,
  },
});
