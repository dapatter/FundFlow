import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../../../..");

describe("Ethereal NDA workflow", () => {
  it("ships the supplied mutual NDA deed as a real DOCX attachment", () => {
    const nda = resolve(root, "artifacts/api-server/assets/ethereal/Ethereal_AI_Mutual_NDA_Deed_Australia.docx");
    expect(existsSync(nda)).toBe(true);
    expect(statSync(nda).size).toBeGreaterThan(20_000);
  });

  it("requires the NDA step before access approval", () => {
    const routes = readFileSync(resolve(root, "artifacts/api-server/src/routes/ethereal-routes.ts"), "utf8");
    const storage = readFileSync(resolve(root, "artifacts/api-server/src/storage.ts"), "utf8");

    expect(routes).toContain('app.post("/api/ethereal/pitch-deck/send-nda/:id", requireAuth');
    expect(routes).toContain("sendEtherealNdaEmail({ to: existing.email, name: existing.name })");
    expect(routes).toContain('status: "nda_sent"');
    expect(routes).not.toContain("Send the NDA before approving data-room access");
    expect(storage).toContain("'pending', 'nda_sent', 'kyc_pending', 'kyc_submitted', 'denied', 'revoked'");
  });

  it("shows separate send-NDA and signed-approval actions in admin", () => {
    const admin = readFileSync(resolve(root, "artifacts/crm/src/pages/ethereal.tsx"), "utf8");
    const api = readFileSync(resolve(root, "artifacts/crm/src/lib/admin-api.ts"), "utf8");

    expect(api).toContain("useSendNda = deckAction('send-nda')");
    expect(admin).toContain("Send NDA");
    expect(admin).toContain("Resend NDA");
    expect(admin).toContain("Confirm signed & send AML/KYC");
  });
});