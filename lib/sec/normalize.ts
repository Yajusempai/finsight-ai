import type { CompanyFinancials, DataPoint, FiscalYear, MetricKey, SourceRef } from "../types";
import { CONCEPTS, LIABILITIES_AND_EQUITY_TAG, TOTAL_EQUITY_TAGS, type PeriodType } from "./concepts";

/** One fact as it appears in SEC companyfacts JSON. */
export interface RawFact {
  start?: string;
  end: string;
  val: number;
  accn: string;
  fy: number | null;
  fp: string | null;
  form: string;
  filed: string;
  frame?: string;
}

export interface CompanyFactsJson {
  cik: number;
  entityName: string;
  facts: Record<string, Record<string, { label?: string; units: Record<string, RawFact[]> }>>;
}

const TAXONOMY = "us-gaap";
const ANNUAL_FORMS = new Set(["10-K", "10-K/A"]);
// 52/53-week fiscal years run 364–371 days; the margin keeps quarters and odd stubs out.
const MIN_DAYS = 350;
const MAX_DAYS = 380;
// shortcut: keeps 5 displayed years + 1 prior year for average-balance ratios; raise if more history is needed.
const MAX_YEARS = 6;

const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86_400_000;

function isAnnual(f: RawFact, period: PeriodType): boolean {
  if (!ANNUAL_FORMS.has(f.form) || typeof f.val !== "number") return false;
  if (period === "instant") return !f.start;
  if (!f.start) return false;
  const d = daysBetween(f.start, f.end);
  return d >= MIN_DAYS && d <= MAX_DAYS;
}

function annualFacts(raw: CompanyFactsJson, tag: string, period: PeriodType): RawFact[] {
  return (raw.facts[TAXONOMY]?.[tag]?.units?.USD ?? []).filter((f) => isAnnual(f, period));
}

export function filingUrl(cik: number | string, accn: string): string {
  return `https://www.sec.gov/Archives/edgar/data/${Number(cik)}/${accn.replace(/-/g, "")}/`;
}

function toSource(raw: CompanyFactsJson, tag: string, f: RawFact): SourceRef {
  return {
    taxonomy: TAXONOMY,
    tag,
    form: f.form,
    accn: f.accn,
    filed: f.filed,
    ...(f.start ? { start: f.start } : {}),
    end: f.end,
    url: filingUrl(raw.cik, f.accn),
  };
}

/** First tag (in priority order) with a value for this period end; latest filing wins (restatements). */
function pick(raw: CompanyFactsJson, tags: string[], period: PeriodType, end: string): SourceRef & { val: number } | null {
  for (const tag of tags) {
    const matches = annualFacts(raw, tag, period).filter((f) => f.end === end);
    if (matches.length === 0) continue;
    const latest = matches.reduce((a, b) => (b.filed >= a.filed ? b : a));
    return { ...toSource(raw, tag, latest), val: latest.val };
  }
  return null;
}

/**
 * Fiscal year ends, labelled with the company's own fiscal year.
 * `fy` on a fact is the fiscal year of the *filing*, not the period (a FY2024 10-K also carries FY2023
 * comparatives with fy=2024). So a period is labelled only from the filing in which it is the latest period.
 */
function fiscalYearEnds(raw: CompanyFactsJson): Map<string, number> {
  const durationTags = Object.values(CONCEPTS)
    .filter((c) => c.period === "duration")
    .flatMap((c) => c.tags);
  const facts = durationTags.flatMap((t) => annualFacts(raw, t, "duration"));

  const latestEndByAccn = new Map<string, string>();
  for (const f of facts) {
    const cur = latestEndByAccn.get(f.accn);
    if (!cur || f.end > cur) latestEndByAccn.set(f.accn, f.end);
  }

  const labels = new Map<string, { fy: number; filed: string }>();
  for (const f of facts) {
    if (f.fy == null || latestEndByAccn.get(f.accn) !== f.end) continue;
    const cur = labels.get(f.end);
    if (!cur || f.filed < cur.filed) labels.set(f.end, { fy: f.fy, filed: f.filed }); // original 10-K wins
  }
  return new Map([...labels].map(([end, { fy }]) => [end, fy]));
}

export function normalizeCompanyFacts(raw: CompanyFactsJson, ticker: string): CompanyFinancials {
  const ends = [...fiscalYearEnds(raw)].sort(([a], [b]) => a.localeCompare(b)).slice(-MAX_YEARS);

  const years: FiscalYear[] = ends.map(([end, fiscalYear]) => {
    const values = {} as Record<MetricKey, DataPoint | null>;
    for (const [key, c] of Object.entries(CONCEPTS) as [MetricKey, (typeof CONCEPTS)[MetricKey]][]) {
      const hit = pick(raw, c.tags, c.period, end);
      if (hit) {
        const { val, ...source } = hit;
        values[key] = { basis: "reported", value: val, source };
      } else {
        values[key] = null;
      }
    }

    if (!values.totalLiabilities) {
      // Some filers (no "Total liabilities" line) only report liabilities + equity. Derive, and say so.
      const le = pick(raw, [LIABILITIES_AND_EQUITY_TAG], "instant", end);
      const eq = pick(raw, TOTAL_EQUITY_TAGS, "instant", end);
      if (le && eq) {
        const { val: leVal, ...leSrc } = le;
        const { val: eqVal, ...eqSrc } = eq;
        values.totalLiabilities = {
          basis: "calculated",
          value: leVal - eqVal,
          formula: `${LIABILITIES_AND_EQUITY_TAG} − ${eq.tag}`,
          inputs: [leSrc, eqSrc],
        };
      }
    }
    return { fiscalYear, end, values };
  });

  return {
    ticker: ticker.toUpperCase(),
    cik: String(raw.cik).padStart(10, "0"),
    name: raw.entityName,
    years,
  };
}
