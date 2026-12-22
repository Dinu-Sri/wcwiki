import { defineConfig } from "@playwright/test";

const port = 3988;
export const baseURL = `http://localhost:${port}`;

// Runs the production build, so run `npm run build` first.
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  timeout: 45_000,
  expect: { timeout: 15_000 },
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    // Uses the installed Chrome, so there is no separate browser to download.
    channel: "chrome",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node tests/e2e/server.mjs",
    url: `${baseURL}/api/stats`,
    reuseExistingServer: false,
    env: { PORT: String(port), BASE_URL: baseURL },
  },
});
