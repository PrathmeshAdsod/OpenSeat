import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  timeout: 180000,
  expect: { timeout: 40000 },
  workers: 1,
  use: {
    channel: "chrome",
    baseURL: process.env.OPENSEAT_URL || "http://127.0.0.1:5178",
    viewport: { width: 1440, height: 1000 },
    trace: "retain-on-failure",
  },
});
