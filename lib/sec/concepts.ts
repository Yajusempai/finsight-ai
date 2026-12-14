import type { MetricKey } from "../types";

/** "duration" = income statement / cash flow (start–end); "instant" = balance sheet (end only). */
export type PeriodType = "duration" | "instant";

/**
 * Candidate us-gaap tags per metric, in priority order. For each fiscal year the first tag
 * that has a value wins, so a company that switched tags (e.g. SalesRevenueNet → ASC 606) still lines up.
 */
export const CONCEPTS: Record<MetricKey, { label: string; period: PeriodType; tags: string[] }> = {
  revenue: {
    label: "Revenue",
    period: "duration",
    tags: [
      "RevenueFromContractWithCustomerExcludingAssessedTax",
      "Revenues",
      "SalesRevenueNet",
      "RevenueFromContractWithCustomerIncludingAssessedTax",
      "SalesRevenueGoodsNet",
    ],
  },
  grossProfit: { label: "Gross Profit", period: "duration", tags: ["GrossProfit"] },
  operatingIncome: { label: "Operating Income", period: "duration", tags: ["OperatingIncomeLoss"] },
  netIncome: { label: "Net Income", period: "duration", tags: ["NetIncomeLoss"] },
  operatingCashFlow: {
    label: "Operating Cash Flow",
    period: "duration",
    tags: [
      "NetCashProvidedByUsedInOperatingActivities",
      "NetCashProvidedByUsedInOperatingActivitiesContinuingOperations",
    ],
  },
  totalAssets: { label: "Total Assets", period: "instant", tags: ["Assets"] },
  totalLiabilities: { label: "Total Liabilities", period: "instant", tags: ["Liabilities"] },
  currentAssets: { label: "Current Assets", period: "instant", tags: ["AssetsCurrent"] },
  currentLiabilities: { label: "Current Liabilities", period: "instant", tags: ["LiabilitiesCurrent"] },
  equity: {
    label: "Stockholders' Equity",
    period: "instant",
    tags: ["StockholdersEquity", "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest"],
  },
  accountsReceivable: { label: "Accounts Receivable", period: "instant", tags: ["AccountsReceivableNetCurrent"] },
};

/** Tags used only to derive Total Liabilities when a company doesn't report it. */
export const LIABILITIES_AND_EQUITY_TAG = "LiabilitiesAndStockholdersEquity";
export const TOTAL_EQUITY_TAGS = [
  "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest",
  "StockholdersEquity",
];
