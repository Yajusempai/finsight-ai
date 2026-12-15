import { describe, expect, it } from "vitest";
import { computeRatios } from "../lib/metrics/ratios";
import { evaluateRules, type FlagId, type RuleResult } from "../lib/flags/rules";
import { fin, year } from "./helpers";
import type { MetricKey } from "../lib/types";

type V = Partial<Record<MetricKey, number>>;
function run(prev: V, cur: V): Record<FlagId, RuleResult> {
  const f = fin([year(2023, prev), year(2024, cur)]);
  const results = evaluateRules(f, computeRatios(f));
  return Object.fromEntries(results.map((r) => [r.id, r])) as Record<FlagId, RuleResult>;
}

describe("Cash Flow Divergence", () => {
  it("triggers when revenue grows and operating cash flow falls, with the evidence", () => {
    const r = run({ revenue: 1000, operatingCashFlow: 200 }, { revenue: 1120, operatingCashFlow: 190 }).cashFlowDivergence;
    expect(r.status).toBe("triggered");
    expect(r.evidence.map((e) => e.value)).toEqual([expect.closeTo(0.12), expect.closeTo(-0.05)]);
    expect(r.comparison?.value).toBeCloseTo(0.17); // 12% − (−5%) = 17pt
    expect(r.evidence[1].detail.inputs.map((i) => i.fiscalYear)).toEqual([2024, 2023]);
  });
  it("is clear when cash flow keeps up", () => {
    expect(run({ revenue: 1000, operatingCashFlow: 200 }, { revenue: 1100, operatingCashFlow: 200 }).cashFlowDivergence.status).toBe("clear");
  });
  it("is clear when revenue falls too", () => {
    expect(run({ revenue: 1000, operatingCashFlow: 200 }, { revenue: 900, operatingCashFlow: 150 }).cashFlowDivergence.status).toBe("clear");
  });
  it("reports insufficient data instead of guessing", () => {
    const r = run({ revenue: 1000 }, { revenue: 1100, operatingCashFlow: 150 }).cashFlowDivergence;
    expect(r.status).toBe("insufficient_data");
    expect(r.reason).toMatch(/Operating Cash Flow Growth/);
  });
});

describe("Receivables Outpacing Revenue", () => {
  it("triggers exactly at the 10pt threshold", () => {
    // revenue +5%, receivables +15% → gap 10pt
    expect(run({ revenue: 1000, accountsReceivable: 100 }, { revenue: 1050, accountsReceivable: 115 }).receivablesOutpacingRevenue.status).toBe("triggered");
  });
  it("is clear just below the threshold", () => {
    expect(run({ revenue: 1000, accountsReceivable: 100 }, { revenue: 1050, accountsReceivable: 114 }).receivablesOutpacingRevenue.status).toBe("clear");
  });
});

describe("Earnings Quality", () => {
  it("triggers when net income rises and operating cash flow falls", () => {
    expect(run({ netIncome: 100, operatingCashFlow: 200 }, { netIncome: 120, operatingCashFlow: 180 }).earningsQuality.status).toBe("triggered");
  });
  it("is clear when both rise", () => {
    expect(run({ netIncome: 100, operatingCashFlow: 200 }, { netIncome: 120, operatingCashFlow: 210 }).earningsQuality.status).toBe("clear");
  });
});

describe("Leverage Increase", () => {
  it("triggers on a +0.5× rise", () => {
    // 1.0× → 1.5× (also +50%)
    expect(run({ totalLiabilities: 100, equity: 100 }, { totalLiabilities: 150, equity: 100 }).leverageIncrease.status).toBe("triggered");
  });
  it("triggers on a +25% rise even when small in absolute terms", () => {
    // 0.4× → 0.5×
    expect(run({ totalLiabilities: 40, equity: 100 }, { totalLiabilities: 50, equity: 100 }).leverageIncrease.status).toBe("triggered");
  });
  it("is clear on a small rise", () => {
    expect(run({ totalLiabilities: 100, equity: 100 }, { totalLiabilities: 110, equity: 100 }).leverageIncrease.status).toBe("clear");
  });
  it("is not evaluated when equity is negative (N/M)", () => {
    expect(run({ totalLiabilities: 100, equity: 100 }, { totalLiabilities: 150, equity: -10 }).leverageIncrease.status).toBe("insufficient_data");
  });
});

describe("Margin Compression", () => {
  it("triggers on a 3pt drop", () => {
    // 20% → 17%
    expect(run({ revenue: 1000, operatingIncome: 200 }, { revenue: 1000, operatingIncome: 170 }).marginCompression.status).toBe("triggered");
  });
  it("is clear on a 2pt drop", () => {
    expect(run({ revenue: 1000, operatingIncome: 200 }, { revenue: 1000, operatingIncome: 180 }).marginCompression.status).toBe("clear");
  });
});

describe("evaluateRules", () => {
  it("skips the first year (no prior) and lists newest year first", () => {
    const f = fin([year(2022, {}), year(2023, {}), year(2024, {})]);
    const years = evaluateRules(f, computeRatios(f)).map((r) => r.fiscalYear);
    expect(years).toEqual([2024, 2024, 2024, 2024, 2024, 2023, 2023, 2023, 2023, 2023]);
  });
  it("never uses verdict words", () => {
    const all = Object.values(run({}, {}));
    for (const r of all) expect(`${r.title} ${r.message} ${r.checks.join(" ")}`).not.toMatch(/fraud|manipulat|misconduct/i);
  });
});
