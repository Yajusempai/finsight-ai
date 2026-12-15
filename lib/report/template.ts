import { priorYear } from "../metrics/ratios";
import { pct, signedPct, usd } from "../format";
import type { DataPoint, FiscalYear } from "../types";
import type { Report, ReportGenerator, ReportInput, ReportSection } from "./generator";

const money = (dp: DataPoint | null) => (dp ? usd(dp.value) : "not reported");
const yoy = (cur: DataPoint | null, prev: DataPoint | null | undefined) =>
  cur && prev && prev.value > 0 ? ` (${signedPct((cur.value - prev.value) / prev.value)} year on year)` : "";
const ptsMove = (cur: number, prev: number) => {
  const d = (cur - prev) * 100;
  return Math.abs(d) < 0.05 ? "unchanged" : `${d > 0 ? "up" : "down"} ${Math.abs(d).toFixed(1)}pt`;
};

function section(id: ReportSection["id"], title: string, paragraphs: string[], bullets: string[] = []): ReportSection {
  return { id, title, paragraphs, bullets };
}

function build({ company, ratios, signals, fiscalYear }: ReportInput): Report {
  const i = company.years.findIndex((y) => y.fiscalYear === fiscalYear);
  if (i < 0) throw new Error(`FY${fiscalYear} is not in the data`);
  const y: FiscalYear = company.years[i];
  const p = priorYear(company.years, i);
  const r = ratios[i].ratios;
  const pr = p ? ratios[i - 1].ratios : null;
  const v = y.values;
  const fy = `FY${fiscalYear}`;
  const triggered = signals.filter((s) => s.status === "triggered");
  const review = triggered.filter((s) => s.level === "Review");
  const unevaluated = signals.filter((s) => s.status === "insufficient_data");

  // Executive summary
  const signalLine =
    triggered.length === 0
      ? `None of the ${signals.length} rules triggered for ${fy}.`
      : `${triggered.length} of ${signals.length} rules triggered for ${fy} (${review.length} Review, ${triggered.length - review.length} Watch): ${triggered.map((s) => s.title).join(", ")}.`;
  const summary = section("summary", "Executive Summary", [
    `${company.name} (${company.ticker}) reported revenue of ${money(v.revenue)}${yoy(v.revenue, p?.values.revenue)} and net income of ${money(v.netIncome)} for ${fy}, which ended ${y.end}.`,
    signalLine,
    "Signals are prompts for further review, not conclusions about fraud or financial distress.",
  ]);

  // Financial performance: the displayed window, oldest → newest
  const window = company.years.slice(0, i + 1).slice(-5);
  const first = window[0];
  const performance = section(
    "performance",
    "Financial Performance",
    [
      window.length > 1
        ? `Over FY${first.fiscalYear}–${fiscalYear}, revenue moved from ${money(first.values.revenue)} to ${money(v.revenue)} and operating cash flow from ${money(first.values.operatingCashFlow)} to ${money(v.operatingCashFlow)}.`
        : `Only ${fy} is available, so no trend can be shown.`,
    ],
    [
      `Revenue: ${money(v.revenue)}${yoy(v.revenue, p?.values.revenue)}`,
      `Operating income: ${money(v.operatingIncome)}${yoy(v.operatingIncome, p?.values.operatingIncome)}`,
      `Net income: ${money(v.netIncome)}${yoy(v.netIncome, p?.values.netIncome)}`,
      `Operating cash flow: ${money(v.operatingCashFlow)}${yoy(v.operatingCashFlow, p?.values.operatingCashFlow)}`,
      `Total assets: ${money(v.totalAssets)}; total liabilities: ${money(v.totalLiabilities)}${v.totalLiabilities?.basis === "calculated" ? " (calculated)" : ""}`,
    ],
  );

  // Profitability
  const marginLine = (label: string, cur: number | null, prev: number | null | undefined) =>
    cur === null ? `${label}: not available` : `${label}: ${pct(cur)}${prev != null ? ` (${ptsMove(cur, prev)} vs FY${p!.fiscalYear})` : ""}`;
  const profitability = section(
    "profitability",
    "Profitability Analysis",
    [
      r.operatingMargin.value !== null && pr?.operatingMargin.value != null
        ? `Operating margin was ${pct(r.operatingMargin.value)}, ${ptsMove(r.operatingMargin.value, pr.operatingMargin.value)} from the prior year.`
        : "Operating margin could not be compared with the prior year.",
    ],
    [
      marginLine("Gross profit margin", r.grossMargin.value, pr?.grossMargin.value),
      marginLine("Operating margin", r.operatingMargin.value, pr?.operatingMargin.value),
      marginLine("Net profit margin", r.netMargin.value, pr?.netMargin.value),
      marginLine("ROA (average assets)", r.roa.value, pr?.roa.value),
      marginLine("ROE (average equity)", r.roe.value, pr?.roe.value),
    ],
  );

  // Liquidity
  const cr = r.currentRatio.value;
  const ocf = v.operatingCashFlow?.value;
  const ni = v.netIncome?.value;
  const liquidity = section("liquidity", "Liquidity Analysis", [
    cr === null
      ? "The current ratio is not available because current assets or current liabilities were not reported."
      : cr < 1
        ? `The current ratio was ${cr.toFixed(2)}×, so current liabilities exceeded current assets at year end. Some large companies run below 1.0× by design; check cash, short-term investments and debt maturities before drawing conclusions.`
        : `The current ratio was ${cr.toFixed(2)}×, so current assets covered current liabilities at year end.`,
    ocf != null && ni != null && ni > 0
      ? `Operating cash flow was ${(ocf / ni).toFixed(2)}× net income${ocf < ni ? ", meaning less cash came in than profit was reported" : ""}.`
      : "Operating cash flow could not be compared with net income.",
  ]);

  // Financial risks
  const de = r.debtToEquity;
  const risks = section(
    "risks",
    "Financial Risks",
    [
      triggered.length === 0
        ? `No rule triggered for ${fy}. This does not rule out issues that the five rules do not cover.`
        : "The following signals triggered. Each links to its evidence: the numbers, formula and source filing.",
      de.value !== null ? `Debt-to-equity (total liabilities ÷ equity) was ${de.value.toFixed(2)}×.` : `Debt-to-equity is not available: ${de.reason}.`,
      ...(unevaluated.length ? [`${unevaluated.length} rule(s) could not be evaluated because of missing data: ${unevaluated.map((s) => s.title).join(", ")}.`] : []),
    ],
    triggered.map((s) => `${s.title} (${s.level}): ${s.message}`),
  );

  // Due diligence questions
  const questions = section(
    "questions",
    "Further Due Diligence Questions",
    ["Questions to answer from the 10-K and management commentary before reaching a view."],
    [
      ...triggered.flatMap((s) => s.checks.map((c) => `${s.title}: review the ${c.charAt(0).toLowerCase()}${c.slice(1)}.`)),
      "Were any prior-year figures restated, and why?",
      "Are there one-off items (gains, impairments, litigation) that distort the year-on-year comparison?",
      "How do these trends compare with direct competitors over the same period?",
    ],
  );

  return {
    title: `${company.name} (${company.ticker}) — ${fy} Financial Research Report`,
    fiscalYear,
    generatedBy: "template",
    sections: [summary, performance, profitability, liquidity, risks, questions],
  };
}

export const templateGenerator: ReportGenerator = {
  generate: async (input) => build(input),
};
