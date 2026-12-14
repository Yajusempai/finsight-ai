import type { CompanyFinancials, DataPoint, FiscalYear, MetricKey } from "../types";

export type RatioKey =
  | "revenueGrowth"
  | "grossMargin"
  | "operatingMargin"
  | "netMargin"
  | "roa"
  | "roe"
  | "currentRatio"
  | "debtToEquity";

/** One reported (or calculated) number that went into a ratio — what the Evidence panel shows. */
export interface RatioInput {
  metric: MetricKey;
  fiscalYear: number;
  point: DataPoint;
}

/** value is a plain fraction (0.25 = 25%) or multiple (1.5×); null comes with the reason. */
export interface RatioValue {
  value: number | null;
  formula: string;
  inputs: RatioInput[];
  reason?: string;
}

export interface YearRatios {
  fiscalYear: number;
  end: string;
  ratios: Record<RatioKey, RatioValue>;
}

export const RATIO_META: Record<RatioKey, { label: string; format: "percent" | "multiple"; formula: string }> = {
  revenueGrowth: { label: "Revenue Growth", format: "percent", formula: "(Revenue − Prior Revenue) ÷ Prior Revenue" },
  grossMargin: { label: "Gross Profit Margin", format: "percent", formula: "Gross Profit ÷ Revenue" },
  operatingMargin: { label: "Operating Margin", format: "percent", formula: "Operating Income ÷ Revenue" },
  netMargin: { label: "Net Profit Margin", format: "percent", formula: "Net Income ÷ Revenue" },
  roa: { label: "ROA", format: "percent", formula: "Net Income ÷ Average Total Assets" },
  roe: { label: "ROE", format: "percent", formula: "Net Income ÷ Average Stockholders' Equity" },
  currentRatio: { label: "Current Ratio", format: "multiple", formula: "Current Assets ÷ Current Liabilities" },
  debtToEquity: { label: "Debt-to-Equity", format: "multiple", formula: "Total Liabilities ÷ Stockholders' Equity" },
};

const MISSING = "Input not reported";

/** The prior fiscal year only if it is the immediately preceding one (≈1 year earlier). */
export function priorYear(years: FiscalYear[], i: number): FiscalYear | null {
  const prev = years[i - 1];
  if (!prev) return null;
  const days = (Date.parse(years[i].end) - Date.parse(prev.end)) / 86_400_000;
  return days >= 350 && days <= 380 ? prev : null;
}

function inputs(...pairs: [MetricKey, FiscalYear | null][]): { list: RatioInput[]; complete: boolean } {
  const list: RatioInput[] = [];
  for (const [metric, y] of pairs) {
    const point = y?.values[metric];
    if (y && point) list.push({ metric, fiscalYear: y.fiscalYear, point });
  }
  return { list, complete: list.length === pairs.length };
}

function ratio(key: RatioKey, num: [MetricKey, FiscalYear], den: [MetricKey, FiscalYear], opts: { positiveDen?: boolean } = {}): RatioValue {
  const formula = RATIO_META[key].formula;
  const { list, complete } = inputs(num, den);
  if (!complete) return { value: null, formula, inputs: list, reason: MISSING };
  const [n, d] = list.map((x) => x.point.value);
  if (opts.positiveDen && d <= 0) return { value: null, formula, inputs: list, reason: "N/M: denominator is zero or negative" };
  if (d === 0) return { value: null, formula, inputs: list, reason: "Denominator is zero" };
  return { value: n / d, formula, inputs: list };
}

/** Growth from prior to current; N/M when the prior value is ≤ 0 (sign flips make % change meaningless). */
export function growth(metric: MetricKey, cur: FiscalYear, prev: FiscalYear | null, formula: string): RatioValue {
  if (!prev) return { value: null, formula, inputs: [], reason: "Prior fiscal year not available" };
  const { list, complete } = inputs([metric, cur], [metric, prev]);
  if (!complete) return { value: null, formula, inputs: list, reason: MISSING };
  const [c, p] = list.map((x) => x.point.value);
  if (p <= 0) return { value: null, formula, inputs: list, reason: "N/M: prior value is zero or negative" };
  return { value: (c - p) / p, formula, inputs: list };
}

/** Net income ÷ average of opening and closing balance. */
function returnOnAverage(key: "roa" | "roe", balance: MetricKey, cur: FiscalYear, prev: FiscalYear | null): RatioValue {
  const formula = RATIO_META[key].formula;
  if (!prev) return { value: null, formula, inputs: [], reason: "Prior year balance not available for the average" };
  const { list, complete } = inputs(["netIncome", cur], [balance, cur], [balance, prev]);
  if (!complete) return { value: null, formula, inputs: list, reason: MISSING };
  const [ni, close, open] = list.map((x) => x.point.value);
  const avg = (close + open) / 2;
  if (avg <= 0) return { value: null, formula, inputs: list, reason: "N/M: average balance is zero or negative" };
  return { value: ni / avg, formula, inputs: list };
}

export function computeRatios(fin: CompanyFinancials): YearRatios[] {
  return fin.years.map((y, i) => {
    const prev = priorYear(fin.years, i);
    return {
      fiscalYear: y.fiscalYear,
      end: y.end,
      ratios: {
        revenueGrowth: growth("revenue", y, prev, RATIO_META.revenueGrowth.formula),
        grossMargin: ratio("grossMargin", ["grossProfit", y], ["revenue", y]),
        operatingMargin: ratio("operatingMargin", ["operatingIncome", y], ["revenue", y]),
        netMargin: ratio("netMargin", ["netIncome", y], ["revenue", y]),
        roa: returnOnAverage("roa", "totalAssets", y, prev),
        roe: returnOnAverage("roe", "equity", y, prev),
        currentRatio: ratio("currentRatio", ["currentAssets", y], ["currentLiabilities", y]),
        debtToEquity: ratio("debtToEquity", ["totalLiabilities", y], ["equity", y], { positiveDen: true }),
      },
    };
  });
}
