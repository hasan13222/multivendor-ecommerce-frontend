import { defineConfig, devices } from "@playwright/test";
import { API_URL } from "./tests/e2e/fixtures";

const PORT = 4173;

// End-to-end tests: a real Chromium driving the Vite dev server. Every request to the
// backend is answered by the mocks in tests/e2e/fixtures.ts, and every other off-site
// request is blocked, so the suite needs no backend and never touches production.
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // --config vite.config.ts: `tsc -b` can leave a stale vite.config.js that Vite would load first.
    command: `npx vite --config vite.config.ts --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // VITE_API_URL here outranks .env, so the app calls the URL the mocks answer
    env: { VITE_PAYMENT_PK: "pk_test_e2e_dummy", VITE_API_URL: API_URL },
  },
});
