import type { CompanyFinancials, DataPoint, FiscalYear, MetricKey } from "../lib/types";

// Synthetic test data builders. Numbers in tests are made up, not real filings.
const KEYS: MetricKey[] = ["revenue", "grossProfit", "operatingIncome", "netIncome", "operatingCashFlow", "totalAssets", "totalLiabilities", "currentAssets", "currentLiabilities", "equity", "accountsReceivable"];

export const dp = (value: number): DataPoint => ({
  basis: "reported",
  value,
  source: { taxonomy: "us-gaap", tag: "X", form: "10-K", accn: "a", filed: "2024-11-01", end: "2024-09-30", url: "u" },
});

export function year(fiscalYear: number, v: Partial<Record<MetricKey, number>>, end = `${fiscalYear}-09-30`): FiscalYear {
  const values = Object.fromEntries(KEYS.map((k) => [k, v[k] === undefined ? null : dp(v[k]!)])) as FiscalYear["values"];
  return { fiscalYear, end, values };
}

export const fin = (years: FiscalYear[]): CompanyFinancials => ({ ticker: "T", cik: "0", name: "T", years });
