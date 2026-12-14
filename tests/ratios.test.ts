import { describe, expect, it } from "vitest";
import { computeRatios } from "../lib/metrics/ratios";
import type { CompanyFinancials, DataPoint, FiscalYear, MetricKey } from "../lib/types";

// Synthetic, round numbers so every expected value can be checked by hand.
const KEYS: MetricKey[] = ["revenue", "grossProfit", "operatingIncome", "netIncome", "operatingCashFlow", "totalAssets", "totalLiabilities", "currentAssets", "currentLiabilities", "equity", "accountsReceivable"];
const dp = (value: number): DataPoint => ({
  basis: "reported",
  value,
  source: { taxonomy: "us-gaap", tag: "X", form: "10-K", accn: "a", filed: "2024-11-01", end: "2024-09-30", url: "u" },
});
function year(fiscalYear: number, end: string, v: Partial<Record<MetricKey, number>>): FiscalYear {
  const values = Object.fromEntries(KEYS.map((k) => [k, v[k] === undefined ? null : dp(v[k]!)])) as FiscalYear["values"];
  return { fiscalYear, end, values };
}
const fin = (years: FiscalYear[]): CompanyFinancials => ({ ticker: "T", cik: "0", name: "T", years });

const y2023 = year(2023, "2023-09-30", { revenue: 1000, netIncome: 100, totalAssets: 1800, equity: 600 });
const y2024 = year(2024, "2024-09-30", {
  revenue: 1200, grossProfit: 480, operatingIncome: 300, netIncome: 150,
  totalAssets: 2200, equity: 400, totalLiabilities: 1800, currentAssets: 900, currentLiabilities: 1000,
});

describe("computeRatios", () => {
  const [r23, r24] = computeRatios(fin([y2023, y2024])).map((y) => y.ratios);

  it("computes all 8 ratios against hand calculations", () => {
    expect(r24.revenueGrowth.value).toBeCloseTo(0.2); // (1200-1000)/1000
    expect(r24.grossMargin.value).toBeCloseTo(0.4); // 480/1200
    expect(r24.operatingMargin.value).toBeCloseTo(0.25); // 300/1200
    expect(r24.netMargin.value).toBeCloseTo(0.125); // 150/1200
    expect(r24.roa.value).toBeCloseTo(0.075); // 150 / ((2200+1800)/2)
    expect(r24.roe.value).toBeCloseTo(0.3); // 150 / ((400+600)/2)
    expect(r24.currentRatio.value).toBeCloseTo(0.9); // 900/1000
    expect(r24.debtToEquity.value).toBeCloseTo(4.5); // 1800/400
  });

  it("keeps formula and the inputs used, for the Evidence panel", () => {
    expect(r24.roe.formula).toBe("Net Income ÷ Average Stockholders' Equity");
    expect(r24.roe.inputs.map((i) => [i.metric, i.fiscalYear, i.point.value])).toEqual([
      ["netIncome", 2024, 150],
      ["equity", 2024, 400],
      ["equity", 2023, 600],
    ]);
  });

  it("returns null with a reason instead of guessing", () => {
    expect(r23.revenueGrowth).toMatchObject({ value: null, reason: "Prior fiscal year not available" });
    expect(r23.grossMargin).toMatchObject({ value: null, reason: "Input not reported" });
    expect(r23.roa.value).toBeNull();
  });

  it("does not treat a gap year as the prior year", () => {
    const y2021 = year(2021, "2021-09-30", { revenue: 500 });
    const [, r] = computeRatios(fin([y2021, y2024])).map((y) => y.ratios);
    expect(r.revenueGrowth.reason).toBe("Prior fiscal year not available");
  });

  it("marks ratios on non-positive bases as N/M", () => {
    const neg = year(2024, "2024-09-30", { revenue: 0, netIncome: 10, equity: -50, totalLiabilities: 900 });
    const prevNeg = year(2023, "2023-09-30", { revenue: -5, equity: -30 });
    const [, r] = computeRatios(fin([prevNeg, neg])).map((y) => y.ratios);
    expect(r.debtToEquity.reason).toMatch(/^N\/M/);
    expect(r.roe.reason).toMatch(/^N\/M/);
    expect(r.revenueGrowth.reason).toMatch(/^N\/M/);
    expect(r.netMargin).toMatchObject({ value: null, reason: "Denominator is zero" });
  });

  it("accepts a 53-week fiscal year as the prior year", () => {
    const a = year(2023, "2023-09-30", { revenue: 100 });
    const b = year(2024, "2024-10-05", { revenue: 110 }); // 371 days later
    expect(computeRatios(fin([a, b]))[1].ratios.revenueGrowth.value).toBeCloseTo(0.1);
  });
});
