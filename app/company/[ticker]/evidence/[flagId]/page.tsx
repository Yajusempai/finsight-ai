import { Suspense } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { withCompany } from "@/components/CompanyPage";
import { badgeLabel, button, card, Disclaimer, MessageCard, Skeleton, StatusBadge } from "@/components/ui";
import { byStatus, type LoadedCompany } from "@/lib/company";
import type { EvidenceMetric, RuleResult } from "@/lib/flags/rules";
import { fmt, usd, usdMillions } from "@/lib/format";
import type { RatioInput } from "@/lib/metrics/ratios";
import { CONCEPTS } from "@/lib/sec/concepts";

export default function EvidencePage({ params, searchParams }: PageProps<"/company/[ticker]/evidence/[flagId]">) {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton /></div>}>
      {withCompany(params, searchParams, async (c) => {
        const { flagId } = await params;
        const r = c.signals.find((s) => s.id === flagId);
        if (!r) return <div className="p-8"><MessageCard title="Signal not found" body={`No rule "${flagId}" was evaluated for FY${c.fy}.`} /></div>;
        return <Evidence c={c} r={r} />;
      })}
    </Suspense>
  );
}

const srcId = (i: RatioInput) => `src-${i.metric}-${i.fiscalYear}`;
const inputLabel = (i: RatioInput) => `${CONCEPTS[i.metric].label} FY${i.fiscalYear}`;
const isGrowth = (e: EvidenceMetric) => e.detail.formula.includes("Prior");

/** The formula with the reported numbers put in, e.g. "($168.0B − $150.0B) ÷ $150.0B". */
function substituted(e: EvidenceMetric): string | null {
  const v = e.detail.inputs.map((i) => usd(i.point.value));
  if (v.length !== 2) return null;
  return isGrowth(e) ? `(${v[0]} − ${v[1]}) ÷ ${v[1]}` : `${v[0]} ÷ ${v[1]}`;
}

function subtitle(e: EvidenceMetric): string {
  const ins = e.detail.inputs;
  if (isGrowth(e) && ins.length === 2) return `FY${ins[0].fiscalYear} ${usd(ins[0].point.value)} vs FY${ins[1].fiscalYear} ${usd(ins[1].point.value)}`;
  return ins.map((i) => `${inputLabel(i)} ${usd(i.point.value)}`).join(" · ") || (e.detail.reason ?? "");
}

function Step({ n, title, sub, value, source }: { n: number; title: string; sub?: string; value: string; source?: string }) {
  return (
    <li className="flex gap-4 rounded-lg border border-slate-200 p-4">
      <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-600">{n}</span>
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{title}</div>
        {sub && <div className="text-[13px] tabular-nums text-slate-500">{sub}</div>}
        {source && <a href={`#${source}`} className="text-[12px] text-blue-600 hover:underline">Source ↓</a>}
      </div>
      <div className="text-[20px] font-semibold tabular-nums">{value}</div>
    </li>
  );
}

function Evidence({ c, r }: { c: LoadedCompany; r: RuleResult }) {
  const base = `/company/${c.ticker}`;
  const q = `?fy=${c.fy}`;
  const order = [...c.signals].sort(byStatus);
  const idx = order.findIndex((s) => s.id === r.id);
  const [prevSig, nextSig] = [order[idx - 1], order[idx + 1]];
  const priorFy = c.data.years[c.yearIndex - 1]?.fiscalYear;
  const inputs = [...new Map(r.evidence.flatMap((e) => e.detail.inputs).map((i) => [srcId(i), i])).values()];
  const result = r.status === "triggered" ? "Triggered" : r.status === "clear" ? "Not triggered" : "Cannot evaluate";

  return (
    <AppShell c={c} active="evidence" path={`/evidence/${r.id}`}>
      <nav aria-label="Breadcrumb" className="text-[13px] text-slate-500">
        <Link href={`${base}/signals${q}`} className="text-blue-600 hover:underline">Red Flag Center</Link> / {r.title}
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-[28px] font-bold text-blue-950">{r.title}</h1>
            <StatusBadge label={badgeLabel(r)} />
          </div>
          <p className="text-[13px] text-slate-500">FY{r.fiscalYear}{priorFy ? ` vs FY${priorFy}` : ""} · Rule: {r.condition}</p>
        </div>
        <div className="flex gap-2">
          {prevSig && <Link href={`${base}/evidence/${prevSig.id}${q}`} className={button("secondary")}>← Previous signal</Link>}
          {nextSig && <Link href={`${base}/evidence/${nextSig.id}${q}`} className={button("secondary")}>Next signal →</Link>}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className={`${card} lg:col-span-2`}>
          <h2 className="text-[20px] font-semibold">Why this was flagged</h2>
          <p className={`mt-3 rounded-lg border px-4 py-3 text-sm ${r.status === "insufficient_data" ? "border-dashed border-slate-300 bg-slate-100 text-slate-600" : "border-blue-200 bg-blue-50"}`}>
            {r.status === "triggered" ? r.message : r.status === "clear" ? `Condition not met for FY${r.fiscalYear}.` : r.reason}
          </p>
          <ol className="mt-4 space-y-3">
            {r.evidence.map((e, k) => (
              <Step key={e.label} n={k + 1} title={e.label} sub={subtitle(e)} value={fmt(e.value, e.format)}
                source={e.detail.inputs[0] && srcId(e.detail.inputs[0])} />
            ))}
            {r.comparison && <Step n={r.evidence.length + 1} title={r.comparison.label} value={fmt(r.comparison.value, r.comparison.format)} />}
            <li className="rounded-lg bg-slate-50 px-4 py-3 text-sm">Rule result: <span className="font-semibold">{result}</span></li>
          </ol>
        </section>

        <div className="space-y-6">
          <section className={card}>
            <h2 className="text-[16px] font-semibold">Calculation</h2>
            <ul className="mt-3 space-y-3 text-[13px]">
              {r.evidence.map((e) => (
                <li key={e.label}>
                  <div className="font-medium">{e.label}</div>
                  <div className="text-slate-500">{e.detail.formula}</div>
                  {substituted(e) && <div className="tabular-nums">= {substituted(e)} = {fmt(e.value, e.format)}</div>}
                </li>
              ))}
            </ul>
          </section>
          <section className={card}>
            <h2 className="text-[16px] font-semibold">What to check next</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-[13px]">{r.checks.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
        </div>
      </div>

      <section className={card}>
        <h2 className="text-[20px] font-semibold">Source data</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="text-left text-slate-500">
              <tr>
                {["Metric", "Period", "Value (USD M)", "XBRL tag", "Form · filed", "Filing"].map((h) => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {inputs.length === 0 && <tr><td colSpan={6} className="py-3 text-slate-500">No source values: {r.reason}</td></tr>}
              {inputs.map((i) => {
                const p = i.point;
                const src = p.basis === "reported" ? p.source : p.inputs[0];
                return (
                  <tr key={srcId(i)} id={srcId(i)} className="scroll-mt-8 border-t border-slate-100 target:bg-blue-50">
                    <td className="py-2 pr-4 font-medium">{CONCEPTS[i.metric].label}</td>
                    <td className="whitespace-nowrap py-2 pr-4 tabular-nums">FY{i.fiscalYear} · {src.start ? `${src.start} – ` : ""}{src.end}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{usdMillions(p.value)}</td>
                    <td className="py-2 pr-4 font-mono text-[12px]">
                      {p.basis === "reported" ? `${src.taxonomy}:${src.tag}` : <>Calculated: {p.formula}</>}
                    </td>
                    <td className="whitespace-nowrap py-2 pr-4">{src.form} · {src.filed}</td>
                    <td className="py-2">
                      <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{src.form} ↗</a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <Disclaimer />
    </AppShell>
  );
}
