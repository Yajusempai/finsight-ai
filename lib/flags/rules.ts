import { growth, priorYear, type RatioValue, type YearRatios } from "../metrics/ratios";
import type { CompanyFinancials } from "../types";
import { THRESHOLDS as T } from "./thresholds";

export type FlagId =
  | "cashFlowDivergence"
  | "receivablesOutpacingRevenue"
  | "earningsQuality"
  | "leverageIncrease"
  | "marginCompression";

/** One number shown in the Evidence panel, with the ratio detail (formula + source inputs) behind it. */
export interface EvidenceMetric {
  label: string;
  value: number | null;
  format: "percent" | "multiple";
  detail: RatioValue;
}

export interface RuleResult {
  id: FlagId;
  title: string;
  /** "Review" = look into this first; "Watch" = keep an eye on it. Never a verdict. */
  level: "Review" | "Watch";
  fiscalYear: number;
  end: string;
  status: "triggered" | "clear" | "insufficient_data";
  condition: string; // the rule in words, thresholds included
  message: string; // one sentence on what it may indicate — shown only when triggered
  checks: string[]; // what to look at next in the filing
  evidence: EvidenceMetric[];
  /** Derived comparison, e.g. the growth gap in points. */
  comparison?: { label: string; value: number; format: "points" | "multiple" };
  reason?: string; // why it couldn't be evaluated
}

const pts = (x: number) => `${Math.round(x * 100)}pt`;
// Thresholds are inclusive; the epsilon stops float noise (0.15 − 0.05 = 0.0999…) from missing a boundary.
const gte = (a: number, b: number) => a >= b - 1e-9;

const metric = (label: string, detail: RatioValue, format: EvidenceMetric["format"] = "percent"): EvidenceMetric => ({
  label,
  value: detail.value,
  format,
  detail,
});

type Base = Pick<RuleResult, "id" | "title" | "level" | "condition" | "message" | "checks">;

function evaluate(base: Base, y: { fiscalYear: number; end: string }, evidence: EvidenceMetric[], test: (v: number[]) => { hit: boolean; comparison?: RuleResult["comparison"] }): RuleResult {
  const head = { ...base, fiscalYear: y.fiscalYear, end: y.end, evidence };
  const missing = evidence.find((e) => e.value === null);
  if (missing) return { ...head, status: "insufficient_data", reason: `${missing.label}: ${missing.detail.reason}` };
  const { hit, comparison } = test(evidence.map((e) => e.value as number));
  return { ...head, status: hit ? "triggered" : "clear", ...(comparison ? { comparison } : {}) };
}

/** Evaluates every rule for every fiscal year that has a prior year. Newest year first. */
export function evaluateRules(fin: CompanyFinancials, ratios: YearRatios[]): RuleResult[] {
  const out: RuleResult[] = [];
  fin.years.forEach((y, i) => {
    const prev = priorYear(fin.years, i);
    if (!prev) return;
    const r = ratios[i].ratios;
    const pr = ratios[i - 1].ratios;
    const g = (m: Parameters<typeof growth>[0], label: string) => growth(m, y, prev, `(${label} − Prior ${label}) ÷ Prior ${label}`);
    const revenue = metric("Revenue Growth", r.revenueGrowth);
    const ocf = metric("Operating Cash Flow Growth", g("operatingCashFlow", "Operating Cash Flow"));

    out.push(
      evaluate(
        {
          id: "cashFlowDivergence",
          title: "Cash Flow Divergence",
          level: "Review",
          condition: "Revenue growth > 0 and operating cash flow growth < 0",
          message: "Revenue grew while operating cash flow fell, so sales may not be converting into cash.",
          checks: ["Receivables and inventory build-up", "Changes in customer payment terms", "Working-capital lines in the cash flow statement"],
        },
        y,
        [revenue, ocf],
        ([rev, cf]) => ({ hit: rev > 0 && cf < 0, comparison: { label: "Growth gap", value: rev - cf, format: "points" } }),
      ),
      evaluate(
        {
          id: "receivablesOutpacingRevenue",
          title: "Receivables Outpacing Revenue",
          level: "Review",
          condition: `Revenue growth > 0 and receivables growth − revenue growth ≥ ${pts(T.receivablesGap)}`,
          message: "Accounts receivable grew much faster than revenue, so collection may be slowing or credit terms loosening.",
          checks: ["Days sales outstanding trend", "Allowance for doubtful accounts", "Revenue recognised near period end"],
        },
        y,
        [revenue, metric("Accounts Receivable Growth", g("accountsReceivable", "Accounts Receivable"))],
        ([rev, ar]) => ({ hit: rev > 0 && gte(ar - rev, T.receivablesGap), comparison: { label: "Growth gap", value: ar - rev, format: "points" } }),
      ),
      evaluate(
        {
          id: "earningsQuality",
          title: "Earnings Quality",
          level: "Review",
          condition: "Net income growth > 0 and operating cash flow growth < 0",
          message: "Net income rose while operating cash flow fell, so earnings may rely on accruals or one-off items.",
          checks: ["Non-cash adjustments in the cash flow statement", "One-off gains in other income", "Changes in accrued liabilities and deferred revenue"],
        },
        y,
        [metric("Net Income Growth", g("netIncome", "Net Income")), ocf],
        ([ni, cf]) => ({ hit: ni > 0 && cf < 0, comparison: { label: "Growth gap", value: ni - cf, format: "points" } }),
      ),
      evaluate(
        {
          id: "leverageIncrease",
          title: "Leverage Increase",
          level: "Watch",
          condition: `Debt-to-Equity up ≥ ${T.leverageRiseAbs.toFixed(1)}× or ≥ ${Math.round(T.leverageRiseRel * 100)}% vs prior year`,
          message: "Financial leverage rose noticeably compared with the prior year.",
          checks: ["New borrowing in the financing section", "Buybacks or losses reducing equity", "Debt maturity schedule"],
        },
        y,
        [metric(`Debt-to-Equity FY${y.fiscalYear}`, r.debtToEquity, "multiple"), metric(`Debt-to-Equity FY${prev.fiscalYear}`, pr.debtToEquity, "multiple")],
        ([cur, before]) => ({
          hit: gte(cur - before, T.leverageRiseAbs) || (before > 0 && gte((cur - before) / before, T.leverageRiseRel)),
          comparison: { label: "Change", value: cur - before, format: "multiple" },
        }),
      ),
      evaluate(
        {
          id: "marginCompression",
          title: "Margin Compression",
          level: "Watch",
          condition: `Operating margin down ≥ ${pts(T.marginDrop)} vs prior year`,
          message: "Operating margin fell compared with the prior year.",
          checks: ["Pricing and product mix", "Cost of revenue trend", "Operating expense growth versus revenue"],
        },
        y,
        [metric(`Operating Margin FY${y.fiscalYear}`, r.operatingMargin), metric(`Operating Margin FY${prev.fiscalYear}`, pr.operatingMargin)],
        ([cur, before]) => ({ hit: gte(before - cur, T.marginDrop), comparison: { label: "Change", value: cur - before, format: "points" } }),
      ),
    );
  });
  return out.sort((a, b) => b.fiscalYear - a.fiscalYear); // stable: rule order kept within a year
}

