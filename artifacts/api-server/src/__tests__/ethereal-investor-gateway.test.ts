import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  parseInvestorRegionQuery,
  serializeInvestorQualification,
  withInvestorRegion,
  type InvestorClassification,
  type InvestorOpportunityInterest,
  type InvestorTicketSize,
} from "../../../ethereal-ai/src/lib/investor-gateway";

const qualification = {
  region: "gulf" as const,
  investorClassification: "institutional" as const,
  ticketSize: "250k-1m" as const,
  opportunityInterest: "hall-1" as const,
  ndaAcknowledged: true as const,
};

describe("Ethereal investor gateway utilities", () => {
  it.each(["gulf", "sea", "us"] as const)(
    "parses the %s regional link",
    (region) => {
      expect(parseInvestorRegionQuery(`?lang=ar&region=${region}`)).toBe(region);
    },
  );

  it.each(["", "?lang=en", "?region=emea", "?region=GULF"])(
    "rejects a missing or invalid region in %s",
    (search) => {
      expect(parseInvestorRegionQuery(search)).toBeNull();
    },
  );

  it("updates region while preserving language, other parameters, and hash", () => {
    const result = withInvestorRegion(
      "https://ethereal.ai/investors?lang=ar&campaign=launch#region-details",
      "sea",
    );

    expect(result.searchParams.get("region")).toBe("sea");
    expect(result.searchParams.get("lang")).toBe("ar");
    expect(result.searchParams.get("campaign")).toBe("launch");
    expect(result.hash).toBe("#region-details");
  });

  it("clears region while preserving unrelated parameters and hash", () => {
    const result = withInvestorRegion(
      "https://ethereal.ai/investors?region=us&lang=en&ref=partner#data-room",
      null,
    );

    expect(result.searchParams.has("region")).toBe(false);
    expect(result.searchParams.get("lang")).toBe("en");
    expect(result.searchParams.get("ref")).toBe("partner");
    expect(result.hash).toBe("#data-room");
  });

  it.each([
    ["institutional", "Institutional investor"],
    ["family-office", "Family office"],
    ["wholesale-professional", "Wholesale / professional investor"],
    ["accredited", "Accredited investor"],
  ] as const)(
    "serializes classification %s with canonical label %s",
    (value, label) => {
      expect(serializeInvestorQualification({
        ...qualification,
        investorClassification: value as InvestorClassification,
      })).toContain(`Investor classification: ${label}`);
    },
  );

  it.each([
    ["under-250k", "Under US$250k equivalent"],
    ["250k-1m", "US$250k–1m equivalent"],
    ["1m-5m", "US$1m–5m equivalent"],
    ["5m-plus", "US$5m+ equivalent"],
  ] as const)(
    "serializes ticket size %s with canonical label %s",
    (value, label) => {
      expect(serializeInvestorQualification({
        ...qualification,
        ticketSize: value as InvestorTicketSize,
      })).toContain(`Indicative ticket size: ${label}`);
    },
  );

  it.each([
    ["hall-1", "Hall 1 SPV preferred equity"],
    ["holdco", "HoldCo Note / SAFE"],
    ["both", "Both opportunities"],
  ] as const)(
    "serializes opportunity %s with canonical label %s",
    (value, label) => {
      expect(serializeInvestorQualification({
        ...qualification,
        opportunityInterest: value as InvestorOpportunityInterest,
      })).toContain(`Opportunity interest: ${label}`);
    },
  );

  it("includes every required qualification line and NDA status exactly once", () => {
    const message = serializeInvestorQualification(qualification);
    const prefixes = [
      "Investor region:",
      "Investor classification:",
      "Indicative ticket size:",
      "Opportunity interest:",
      "NDA status:",
    ];

    expect(message.split("\n")).toHaveLength(5);
    for (const prefix of prefixes) {
      expect(message.split(prefix)).toHaveLength(2);
      expect(message).toMatch(new RegExp(`${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} .+`));
    }
  });

  it("wires production pages to the tested shared utilities", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const frontendSource = resolve(here, "../../../ethereal-ai/src");
    const home = readFileSync(resolve(frontendSource, "pages/Home.tsx"), "utf8");
    const form = readFileSync(
      resolve(frontendSource, "components/forms/PitchDeckRequestForm.tsx"),
      "utf8",
    );

    expect(home).toContain('from "@/lib/investor-gateway"');
    expect(home).toContain("parseInvestorRegionQuery(");
    expect(home).toContain("withInvestorRegion(");
    expect(form).toContain('from "@/lib/investor-gateway"');
    expect(form).toContain("serializeInvestorQualification(values)");
  });
});