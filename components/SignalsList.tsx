import type { RuleResult } from "@/lib/flags/rules";
import type { DataPoint } from "@/lib/types";
import { CONCEPTS } from "@/lib/sec/concepts";

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });
const fmt = (v: number | null, f: string) => (v === null ? "—" : f === "multiple" ? `${v.toFixed(2)}×` : f === "points" ? `${(v * 100).toFixed(1)}pt` : pct(v));

function Source({ p }: { p: DataPoint }) {
  if (p.basis === "calculated") return <span className="text-amber-700">Calculated: {p.formula}</span>;
  const s = p.source;
  return (
    <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline">
      {s.taxonomy}:{s.tag} · {s.form} filed {s.filed}
    </a>
  );
}

// Temporary layout: the Red Flag Center / Evidence Explorer follow the Figma design (Stage 4).
export function SignalsList({ results }: { results: RuleResult[] }) {
  const latest = results[0]?.fiscalYear;
  const shown = results.filter((r) => r.fiscalYear === latest);
  if (shown.length === 0) return <p className="text-sm text-slate-500">Signals need at least two consecutive fiscal years of data.</p>;
  return (
    <div className="space-y-2">
      <h2 className="font-semibold text-blue-950">Detected Financial Signals — FY{latest}</h2>
      {shown.map((r) => (
        <details key={r.id} className="rounded-lg border border-slate-200 bg-white p-4" open={r.status === "triggered"}>
          <summary className="flex cursor-pointer items-center gap-2">
            <span className="font-medium">{r.title}</span>
            {r.status === "triggered" && <span className="rounded bg-amber-100 px-1.5 text-xs font-medium text-amber-800">{r.level}</span>}
            {r.status === "clear" && <span className="text-xs text-emerald-700">Not triggered</span>}
            {r.status === "insufficient_data" && <span className="text-xs text-slate-500">Not evaluated — {r.reason}</span>}
          </summary>
          <div className="mt-3 space-y-2 text-sm">
            {r.status === "triggered" && <p>{r.message}</p>}
            <p className="text-slate-500">Rule: {r.condition}</p>
            <ol className="list-decimal space-y-2 pl-5">
              {r.evidence.map((e) => (
                <li key={e.label}>
                  <span className="font-medium">{e.label}: {fmt(e.value, e.format)}</span>
                  <span className="text-slate-500"> = {e.detail.formula}</span>
                  <ul className="mt-1 space-y-0.5 text-xs">
                    {e.detail.inputs.map((i) => (
                      <li key={`${i.metric}-${i.fiscalYear}`}>
                        {CONCEPTS[i.metric].label} FY{i.fiscalYear}: {usd.format(i.point.value)} — <Source p={i.point} />
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
              {r.comparison && <li><span className="font-medium">{r.comparison.label}: {fmt(r.comparison.value, r.comparison.format)}</span></li>}
            </ol>
          </div>
        </details>
      ))}
      <p className="text-xs text-slate-500">Signals flag patterns worth further review. They are not findings of fraud or financial distress.</p>
    </div>
  );
}
