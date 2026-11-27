export const INVESTOR_REGIONS = ["gulf", "sea", "us"] as const;
export type InvestorRegion = (typeof INVESTOR_REGIONS)[number];

export const INVESTOR_CLASSIFICATIONS = [
  "institutional",
  "family-office",
  "wholesale-professional",
  "accredited",
] as const;
export type InvestorClassification = (typeof INVESTOR_CLASSIFICATIONS)[number];

export const INVESTOR_TICKET_SIZES = [
  "under-250k",
  "250k-1m",
  "1m-5m",
  "5m-plus",
] as const;
export type InvestorTicketSize = (typeof INVESTOR_TICKET_SIZES)[number];

export const INVESTOR_OPPORTUNITY_INTERESTS = ["hall-1", "holdco", "both"] as const;
export type InvestorOpportunityInterest = (typeof INVESTOR_OPPORTUNITY_INTERESTS)[number];

const regionValues: ReadonlySet<string> = new Set(INVESTOR_REGIONS);

export function parseInvestorRegion(value: unknown): InvestorRegion | null {
  return typeof value === "string" && regionValues.has(value)
    ? value as InvestorRegion
    : null;
}

export function parseInvestorRegionQuery(search: string): InvestorRegion | null {
  return parseInvestorRegion(new URLSearchParams(search).get("region"));
}

export function withInvestorRegion(
  input: string | URL,
  region: InvestorRegion | null,
): URL {
  const url = new URL(input.toString());
  if (region) {
    url.searchParams.set("region", region);
  } else {
    url.searchParams.delete("region");
  }
  return url;
}

export const INVESTOR_REGION_LABELS: Record<InvestorRegion, string> = {
  gulf: "Middle East / Gulf",
  sea: "Southeast Asia",
  us: "United States",
};

export const INVESTOR_CLASSIFICATION_LABELS: Record<InvestorClassification, string> = {
  institutional: "Institutional investor",
  "family-office": "Family office",
  "wholesale-professional": "Wholesale / professional investor",
  accredited: "Accredited investor",
};

export const INVESTOR_TICKET_SIZE_LABELS: Record<InvestorTicketSize, string> = {
  "under-250k": "Under US$250k equivalent",
  "250k-1m": "US$250k–1m equivalent",
  "1m-5m": "US$1m–5m equivalent",
  "5m-plus": "US$5m+ equivalent",
};

export const INVESTOR_OPPORTUNITY_INTEREST_LABELS: Record<InvestorOpportunityInterest, string> = {
  "hall-1": "Hall 1 SPV preferred equity",
  holdco: "HoldCo Note / SAFE",
  both: "Both opportunities",
};

export type InvestorQualification = {
  region: InvestorRegion;
  investorClassification: InvestorClassification;
  ticketSize: InvestorTicketSize;
  opportunityInterest: InvestorOpportunityInterest;
  ndaAcknowledged: true;
};

export function serializeInvestorQualification(
  qualification: InvestorQualification,
): string {
  return [
    `Investor region: ${INVESTOR_REGION_LABELS[qualification.region]}`,
    `Investor classification: ${INVESTOR_CLASSIFICATION_LABELS[qualification.investorClassification]}`,
    `Indicative ticket size: ${INVESTOR_TICKET_SIZE_LABELS[qualification.ticketSize]}`,
    `Opportunity interest: ${INVESTOR_OPPORTUNITY_INTEREST_LABELS[qualification.opportunityInterest]}`,
    "NDA status: Required before detailed DCF access",
  ].join("\n");
}