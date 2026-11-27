import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const frontendRoot = resolve(here, "../../../ethereal-ai");
const termsSource = readFileSync(resolve(frontendRoot, "src/lib/investment-terms.ts"), "utf8");
const homeSource = readFileSync(resolve(frontendRoot, "src/pages/Home.tsx"), "utf8");
const deckSource = readFileSync(resolve(frontendRoot, "src/pages/PitchDeck.tsx"), "utf8");
const pdfPath = resolve(here, "../../assets/ethereal/investment-overview.pdf");

const obsoleteClaims = [
  /bridge\s*(round|to series|A\$12)/i,
  /chair capital/i,
  /A\$112m/i,
  /2\s*[x×]\s*(repayment|or)/i,
  /50%\s*(conversion|optionality)/i,
];

describe("Ethereal current investor terms", () => {
  it("keeps public and gated pages on the same typed terms source", () => {
    for (const source of [homeSource, deckSource]) {
      expect(source).toContain('from "@/lib/investment-terms"');
      expect(source).toContain("HALL_1_SPV_TERMS");
      expect(source).toContain("HOLDCO_TERMS");
      expect(source).toContain("SUPPORTING_TERMS");
    }
  });

  it("contains the complete Hall 1 and HoldCo economics", () => {
    [
      "US$15-25m Target",
      "14% (Indicative) + PIK toggle",
      "1.0x Non-participating",
      "Mandatory @ Month 36",
      "(or refinance / hall sale)",
      "Post-Month 18 @ 105-110%",
      "Share pledge & waterfall",
      "(No GPU lien)",
      "A$1-2m Target",
      "A$50,000",
      "12 Months",
      "SAFE or Convertible Note",
      "20%",
      "10-12% accrual",
      "(Repayable at 1.0x + interest if cash permits)",
      "~80% LVR senior GPU loan sits ahead",
      "~10% Debt Service Reserve Account (DSRA)",
      "Cash coupon paid only at DSCR ≥ 1.15x",
      "36-month offtake and senior amortisation tenor",
      "All terms are indicative and subject to final documentation.",
    ].forEach((term) => expect(termsSource).toContain(term));
  });

  it("does not retain known obsolete claims in the gated deck", () => {
    obsoleteClaims.forEach((claim) => expect(deckSource).not.toMatch(claim));
  });

  it("ships a current, safe Investment Overview PDF", () => {
    const text = execFileSync("pdftotext", [pdfPath, "-"], { encoding: "utf8" });
    [
      "Hall 1 SPV Preferred Equity",
      "US$15-25m",
      "14% indicative base coupon",
      "A$1-2m",
      "A$50,000",
      "subject to final documentation",
      "complete DCF",
    ].forEach((term) => expect(text).toContain(term));
    obsoleteClaims.forEach((claim) => expect(text).not.toMatch(claim));
  });
});