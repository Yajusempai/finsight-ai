export type MetricKey =
  | "revenue"
  | "grossProfit"
  | "operatingIncome"
  | "netIncome"
  | "operatingCashFlow"
  | "totalAssets"
  | "totalLiabilities"
  | "currentAssets"
  | "currentLiabilities"
  | "equity"
  | "accountsReceivable";

/** Where a reported value came from in EDGAR. */
export interface SourceRef {
  taxonomy: string; // e.g. "us-gaap"
  tag: string; // XBRL concept actually used
  form: string; // 10-K or 10-K/A
  accn: string; // accession number
  filed: string; // filing date (YYYY-MM-DD)
  start?: string; // period start (duration items only)
  end: string; // period end / balance sheet date
  url: string; // EDGAR filing index
}

export type DataPoint =
  | { basis: "reported"; value: number; source: SourceRef }
  | { basis: "calculated"; value: number; formula: string; inputs: SourceRef[] };

export interface FiscalYear {
  fiscalYear: number; // the company's own fiscal-year label (e.g. NVDA FY2025 ends Jan 2025)
  end: string; // fiscal year end date
  values: Record<MetricKey, DataPoint | null>; // null = not reported, never estimated
}

export interface CompanyFinancials {
  ticker: string;
  cik: string; // zero-padded to 10 digits
  name: string;
  years: FiscalYear[]; // oldest → newest
}
