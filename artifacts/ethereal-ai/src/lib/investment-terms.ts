export type InvestmentTerm = {
  readonly label: string;
  readonly value: string;
  readonly detail?: string;
};

export type InvestmentInstrument = {
  readonly opportunityLabel: string;
  readonly name: string;
  readonly target: string;
  readonly description: string;
  readonly terms: readonly InvestmentTerm[];
};

/**
 * Single reviewed source for the economics displayed on both the public
 * landing page and the approved-investor deck. Values intentionally retain
 * the exact English landing-page copy so LandingCopy can translate them by key.
 */
export const HALL_1_SPV_TERMS: InvestmentInstrument = {
  opportunityLabel: "Primary Opportunity",
  name: "SPV Preferred Equity",
  target: "US$15-25m Target",
  description: "Redeemable cumulative preferred equity with credit-style underwriting.",
  terms: [
    { label: "Base Coupon", value: "14% (Indicative) + PIK toggle" },
    { label: "Liquidation Pref", value: "1.0x Non-participating" },
    { label: "Redemption", value: "Mandatory @ Month 36", detail: "(or refinance / hall sale)" },
    { label: "Call Option", value: "Post-Month 18 @ 105-110%" },
    { label: "Security", value: "Share pledge & waterfall", detail: "(No GPU lien)" },
  ],
} as const;

export const HOLDCO_TERMS: InvestmentInstrument = {
  opportunityLabel: "Secondary Opportunity",
  name: "HoldCo Note / SAFE",
  target: "A$1-2m Target",
  description: "Unsecured HoldCo entry point ahead of potential equity rounds.",
  terms: [
    { label: "Minimum", value: "A$50,000" },
    { label: "Term", value: "12 Months" },
    { label: "Instrument", value: "SAFE or Convertible Note" },
    { label: "Conversion Discount", value: "20%" },
    {
      label: "Interest (If Note)",
      value: "10-12% accrual",
      detail: "(Repayable at 1.0x + interest if cash permits)",
    },
  ],
} as const;

export const SUPPORTING_TERMS = {
  seniorGpuLvr: "~80% LVR senior GPU loan sits ahead",
  dsra: "~10% Debt Service Reserve Account (DSRA)",
  distributionPriority: "Preferred paid only after senior debt and DSRA",
  cashCouponTest: "Cash coupon paid only at DSCR ≥ 1.15x",
  tenor: "36-month offtake and senior amortisation tenor",
  disclaimer: "All terms are indicative and subject to final documentation.",
} as const;