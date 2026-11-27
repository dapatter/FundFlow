import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright configuration for bfcache and revocation E2E tests.
 *
 * Requires the development server to be running before executing:
 *   pnpm --filter @workspace/spartan-capital run dev  # web app on $PORT
 *   pnpm --filter @workspace/api-server run dev       # API on port 5000
 *
 * Browser binaries must be installed once:
 *   pnpm exec playwright install chromium
 *
 * Run E2E tests:
 *   pnpm --filter @workspace/spartan-capital run test:e2e
 */
export default defineConfig({
  testDir: "./src/e2e",
  testMatch: "**/*.spec.ts",
  timeout: 30_000,
  retries: 0,

  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${process.env.PORT ?? 5173}`,
    trace: "on-first-retry",
    // Enable BackForwardCache so the browser can actually bfcache pages.
    // Without this flag, Chromium disables bfcache in non-production configs.
    launchOptions: {
      args: ["--enable-features=BackForwardCache"],
    },
  },

  projects: [
    {
      name: "chromium-bfcache",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
