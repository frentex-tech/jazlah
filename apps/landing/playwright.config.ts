import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:3002",
    timezoneId: "Asia/Riyadh",
    reducedMotion: "reduce",
  },
  webServer: {
    command: "python3 -m http.server 3002 --bind 127.0.0.1 --directory " + (process.env.CAPTURE_BASE ? "../../base/apps/landing/out" : "out"),
    port: 3002,
  },
});
