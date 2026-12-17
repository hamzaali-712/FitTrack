import { defineConfig } from "@playwright/test";

const chromiumURL = "http://127.0.0.1:5189";
const webkitURL = "http://127.0.0.1:5190";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 2,
  use: { actionTimeout: 10_000, trace: "retain-on-failure" },
  projects: [
    { name: "chromium-desktop", use: { baseURL: chromiumURL, browserName: "chromium", viewport: { width: 1440, height: 960 } } },
    { name: "webkit-mobile", use: { baseURL: webkitURL, browserName: "webkit", viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true } },
  ],
  // Each browser runs against its own database and real per-IP auth limits.
  webServer: [chromiumURL, webkitURL].map((url) => ({
    command: "node e2e/server.mjs",
    env: { FITTRACK_E2E_PORT: new URL(url).port },
    url: `${url}/api/v1/ready`,
    timeout: 120_000,
  })),
});
