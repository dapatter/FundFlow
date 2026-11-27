import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const read = (path: string) => readFileSync(resolve(root, path), "utf8");

describe("Ethereal AML/KYC workflow", () => {
  it("offers AML/KYC independently without blocking data-room approval", () => {
    const routes = read("artifacts/api-server/src/routes/ethereal-routes.ts");
    const storage = read("artifacts/api-server/src/storage.ts");
    expect(routes).toContain('app.post("/api/ethereal/pitch-deck/start-kyc/:id", requireAuth');
    expect(routes).toContain('status: "kyc_pending"');
    expect(routes).toContain('status: "kyc_submitted"');
    expect(routes).not.toContain("AML/KYC must be submitted before approving data-room access");
    expect(storage).toContain("'pending', 'nda_sent', 'kyc_pending', 'kyc_submitted', 'denied', 'revoked'");
  });

  it("provides a token-gated investor form with secure document uploads", () => {
    const app = read("artifacts/ethereal-ai/src/App.tsx");
    const form = read("artifacts/ethereal-ai/src/pages/Kyc.tsx");
    expect(app).toContain('<Route path="/kyc" component={Kyc} />');
    expect(form).toContain("/api/ethereal/kyc/verify");
    expect(form).toContain("/api/storage/uploads/request-url");
    expect(form).toContain("/api/ethereal/kyc/submit");
    expect(form).toContain("B — Applicant Name(s)");
    expect(form).toContain("D — Tax File Number / ABN / Exemption");
    expect(form).toContain("F–G — Contact Details");
    expect(form).toContain("H — Identity & Supporting Documents");
  });

  it("makes the KYC submission reviewable before access is granted", () => {
    const admin = read("artifacts/crm/src/pages/ethereal.tsx");
    expect(admin).toContain("Confirm signed & send AML/KYC");
    expect(admin).toContain("Review passport");
    expect(admin).toContain("Send AML/KYC");
    expect(admin).toContain("<ShieldCheck className=\"w-4 h-4 mr-2\" /> Approve Pitch Deck");
  });
});