/**
 * Playwright E2E tests for bfcache-restore access revocation.
 *
 * These tests run in a real Chromium browser (launched with
 * --enable-features=BackForwardCache so the browser can bfcache pages) and
 * exercise the full JavaScript stack from the PageTransitionEvent down through
 * the React component wiring to the wouter redirect.  Only the network layer
 * is intercepted via page.route() to avoid needing a live API server.
 *
 * Prerequisites
 * -------------
 *   # Install browser binary once per machine/CI environment:
 *   pnpm exec playwright install chromium
 *
 *   # Start the Vite dev server first (in a separate terminal):
 *   pnpm --filter @workspace/spartan-capital run dev
 *
 *   # Then run these tests:
 *   pnpm --filter @workspace/spartan-capital run test:e2e
 *
 * Alternative CI setup (start server automatically):
 *   Add `webServer: { command: "pnpm dev", port: 5173 }` to playwright.config.ts
 *   to let Playwright start and stop the dev server automatically.
 *
 * Relationship to the manual smoke test
 * --------------------------------------
 * These tests substitute for (and complement) the manual smoke test described
 * in the jsdom test files.  They test the same JavaScript execution path in a
 * real Chromium browser rather than jsdom, catching browser-specific quirks
 * that jsdom cannot emulate.  The --enable-features=BackForwardCache flag puts
 * Chromium into the same bfcache-eligible state it uses on mobile, so the
 * PageTransitionEvent with persisted=true correctly models what iOS Safari and
 * Android Chrome produce on swipe-back navigation.
 *
 * For the definitive end-to-end confirmation (real OS process suspension,
 * actual bfcache entry via swipe-back, SSE stream teardown and reconnect),
 * the manual checklist in bfcache-revocation.test.ts must still be run on a
 * physical device.
 */

import { test, expect, type Page, type Route } from "@playwright/test";

// ---------------------------------------------------------------------------
// Shared setup helpers
// ---------------------------------------------------------------------------

const TEST_TOKEN = "e2e-test-token-abc123";

/**
 * Intercepts all /api/pitch-deck/* requests and provides controlled responses.
 *
 * `verifySequence` is consumed in order: the first element answers the first
 * /verify call (on component mount), the second answers the bfcache re-verify,
 * and so on.  All /view and /events requests are silently ignored.
 */
async function mockPitchDeckAPI(
  page: Page,
  verifySequence: object[],
): Promise<void> {
  let verifyCallIndex = 0;

  await page.route("**/api/pitch-deck/verify**", async (route: Route) => {
    const response = verifySequence[verifyCallIndex] ?? { valid: false };
    verifyCallIndex++;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(response),
    });
  });

  // SSE events endpoint: return a minimal text/event-stream response that
  // stays open.  Playwright auto-closes it when the test ends.
  await page.route("**/api/pitch-deck/events**", async (route: Route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      headers: { "Cache-Control": "no-cache", Connection: "keep-alive" },
      body: "event: connected\ndata: {}\n\n",
    });
  });

  await page.route("**/api/pitch-deck/view**", async (route: Route) => {
    await route.fulfill({ status: 200, body: JSON.stringify({ ok: true }) });
  });
}

/**
 * Navigate to the pitch deck and wait for the loading spinner to disappear
 * (i.e. the initial verify has completed and authState is "verified").
 */
async function openDeckAndWaitForAuth(page: Page): Promise<void> {
  await page.goto(`/pitch-deck?token=${TEST_TOKEN}`);
  // The spinner text is visible while authState="loading"
  await expect(page.getByText(/verifying access/i)).not.toBeVisible({
    timeout: 8_000,
  });
}

/**
 * Simulate a bfcache restore by dispatching a PageTransitionEvent with
 * persisted=true on window.  This mirrors what the browser produces when
 * the user swipes back to a bfcache-eligible page on iOS Safari / Android
 * Chrome.  The --enable-features=BackForwardCache launch flag ensures the
 * Chromium process is configured to use bfcache, making this event semantics-
 * equivalent to a real bfcache restore for the JavaScript code under test.
 */
async function simulateBfcacheRestore(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe("bfcache restore — revocation redirect (Chromium + BackForwardCache)", () => {
  test.beforeEach(async ({ page }) => {
    // Suppress console errors from unmounted component fetch calls to keep
    // test output clean.
    page.on("console", () => {});
  });

  // -------------------------------------------------------------------------
  // Primary path: token revoked while page is in bfcache
  // -------------------------------------------------------------------------

  test("redirects to /?accessRevoked=1 when token is revoked on bfcache restore", async ({
    page,
  }) => {
    await mockPitchDeckAPI(page, [
      { valid: true, name: "E2E Investor" }, // initial mount verify
      { valid: false },                       // bfcache re-verify (revoked)
    ]);

    await openDeckAndWaitForAuth(page);
    await simulateBfcacheRestore(page);

    await expect(page).toHaveURL(/accessRevoked=1/, { timeout: 5_000 });
  });

  // -------------------------------------------------------------------------
  // Expired-link variant
  // -------------------------------------------------------------------------

  test("redirects to /?linkExpired=1 when token expires on bfcache restore", async ({
    page,
  }) => {
    await mockPitchDeckAPI(page, [
      { valid: true, name: "E2E Investor" },
      { valid: false, expired: true },
    ]);

    await openDeckAndWaitForAuth(page);
    await simulateBfcacheRestore(page);

    await expect(page).toHaveURL(/linkExpired=1/, { timeout: 5_000 });
  });

  // -------------------------------------------------------------------------
  // Valid-token control: no redirect, deck stays visible
  // -------------------------------------------------------------------------

  test("stays on the deck when token is still valid on bfcache restore", async ({
    page,
  }) => {
    await mockPitchDeckAPI(page, [
      { valid: true, name: "E2E Investor" },
      { valid: true, name: "E2E Investor" },
    ]);

    await openDeckAndWaitForAuth(page);

    // Confirm the deck is visible before restore.
    await expect(page).toHaveURL(/\/pitch-deck/);

    await simulateBfcacheRestore(page);

    // Give the async verify time to resolve; URL must NOT change.
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/pitch-deck/);
    await expect(page).not.toHaveURL(/accessRevoked/);
    await expect(page).not.toHaveURL(/linkExpired/);
  });

  // -------------------------------------------------------------------------
  // Guard: pageshow with persisted=false must NOT trigger re-verify
  // -------------------------------------------------------------------------

  test("does NOT redirect when pageshow fires with persisted=false", async ({
    page,
  }) => {
    // If the persisted=false guard is missing, a regular page load would
    // trigger a second verify call with the revoked payload below, causing
    // an incorrect redirect.
    let verifyCount = 0;
    await page.route("**/api/pitch-deck/verify**", async (route: Route) => {
      verifyCount++;
      const body = verifyCount === 1 ? { valid: true } : { valid: false };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    });
    await page.route("**/api/pitch-deck/events**", async (route: Route) => {
      await route.fulfill({ status: 200, contentType: "text/event-stream", body: "event: connected\ndata: {}\n\n" });
    });
    await page.route("**/api/pitch-deck/view**", async (route: Route) => {
      await route.fulfill({ status: 200, body: "{}" });
    });

    await openDeckAndWaitForAuth(page);

    // Fire pageshow with persisted=false (regular navigation, not bfcache).
    await page.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: false }));
    });

    await page.waitForTimeout(500);

    // URL must remain on /pitch-deck — no spurious redirect.
    await expect(page).toHaveURL(/\/pitch-deck/);
    await expect(page).not.toHaveURL(/accessRevoked/);
  });
});
