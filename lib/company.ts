import { evaluateRules, type RuleResult } from "./flags/rules";
import { computeRatios } from "./metrics/ratios";
import { cleanTicker } from "./sec/client";
import { getCompanyFinancials } from "./sec/data";

const STATUS_ORDER = (r: RuleResult) => (r.status === "triggered" ? (r.level === "Review" ? 0 : 1) : r.status === "clear" ? 2 : 3);
/** Review → Watch → Not triggered → Cannot evaluate; stable within a state. */
export const byStatus = (a: RuleResult, b: RuleResult) => STATUS_ORDER(a) - STATUS_ORDER(b);

/**
 * The full pipeline for one page view: financials → ratios → rules, plus the selected fiscal year
 * (?fy=, default the newest year that has a prior year, i.e. the newest year with rule results).
 */
export async function loadCompany(rawTicker: string, fyParam?: string | string[]) {
  const ticker = cleanTicker(decodeURIComponent(rawTicker));
  if (!ticker) return { ok: false as const, kind: "invalid" as const, ticker: rawTicker, message: "Use a US ticker such as AAPL or BRK-B." };
  const res = await getCompanyFinancials(ticker);
  if (!res.ok) return { ...res, ticker };

  const data = res.data;
  const ratios = computeRatios(data);
  const results = evaluateRules(data, ratios);
  const signalYears = [...new Set(results.map((r) => r.fiscalYear))]; // newest first
  const asked = Number(Array.isArray(fyParam) ? fyParam[0] : fyParam);
  const fy = signalYears.includes(asked) ? asked : (signalYears[0] ?? data.years.at(-1)?.fiscalYear ?? null);
  const yearIndex = data.years.findIndex((y) => y.fiscalYear === fy);

  return {
    ok: true as const,
    ticker,
    data,
    ratios,
    fy,
    yearIndex,
    signalYears,
    signals: results.filter((r) => r.fiscalYear === fy), // rule order
    triggeredByYear: signalYears.map((y) => ({ fiscalYear: y, count: results.filter((r) => r.fiscalYear === y && r.status === "triggered").length })),
  };
}

export type LoadedCompany = Extract<Awaited<ReturnType<typeof loadCompany>>, { ok: true }>;
