import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../../../..");

describe("Ethereal enquiries admin", () => {
  it("keeps the admin query wired to the authenticated enquiries route", () => {
    const api = readFileSync(resolve(root, "artifacts/crm/src/lib/admin-api.ts"), "utf8");
    const routes = readFileSync(resolve(root, "artifacts/api-server/src/routes/ethereal-routes.ts"), "utf8");

    expect(api).toContain("apiFetch('/api/ethereal/enquiries')");
    expect(routes).toContain('app.get("/api/ethereal/enquiries", requireAuth');
    expect(routes).toContain("storage.getAllEtherealEnquiries()");
  });

  it("opens enquiries by default and never hides a failed request", () => {
    const page = readFileSync(resolve(root, "artifacts/crm/src/pages/ethereal.tsx"), "utf8");

    expect(page).toContain('defaultValue="enquiries"');
    expect(page).toContain("isError");
    expect(page).toContain('data-testid="enquiries-error"');
    expect(page).toContain('data-testid="button-retry-enquiries"');
    expect(page).toContain('data-testid="enquiries-count"');
  });
});