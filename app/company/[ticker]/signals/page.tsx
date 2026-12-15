import { Suspense } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { withCompany } from "@/components/CompanyPage";
import { SignalCard } from "@/components/SignalCard";
import { badgeLabel, card, Disclaimer, focus, Overline, Skeleton, type BadgeLabel } from "@/components/ui";
import { byStatus, type LoadedCompany } from "@/lib/company";

const FILTERS: ("All" | BadgeLabel)[] = ["All", "Review", "Watch", "Not triggered", "Cannot evaluate"];

export default function SignalsPage({ params, searchParams }: PageProps<"/company/[ticker]/signals">) {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton /></div>}>
      {withCompany(params, searchParams, async (c) => {
        const f = (await searchParams).filter;
        const filter = FILTERS.find((x) => x === f) ?? "All";
        return <Signals c={c} filter={filter} />;
      })}
    </Suspense>
  );
}

function Signals({ c, filter }: { c: LoadedCompany; filter: (typeof FILTERS)[number] }) {
  const base = `/company/${c.ticker}`;
  const sorted = [...c.signals].sort(byStatus);
  const shown = filter === "All" ? sorted : sorted.filter((s) => badgeLabel(s) === filter);
  return (
    <AppShell c={c} active="signals" path="/signals">
      <header>
        <Overline>Red Flag Center</Overline>
        <h1 className="text-[28px] font-bold text-blue-950">Detected financial signals · FY{c.fy}</h1>
        <p className="text-[13px] text-slate-500">{c.signals.length} rules evaluated against FY{c.fy} and the prior fiscal year.</p>
      </header>
      <section className={card} aria-label="Signals by fiscal year">
        <h2 className="text-[16px] font-semibold">Triggered signals by year</h2>
        <p className="text-[12px] text-slate-500">Every fiscal year SEC has data for. Pick a year to see its signals.</p>
        <ol className="mt-3 flex flex-wrap gap-2">
          {c.triggeredByYear.map(({ fiscalYear, count }) => (
            <li key={fiscalYear}>
              <Link href={`${base}/signals?fy=${fiscalYear}`} aria-current={fiscalYear === c.fy ? "true" : undefined}
                className={`flex flex-col items-center rounded-lg border px-3 py-1.5 text-[12px] tabular-nums ${focus} ${fiscalYear === c.fy ? "border-blue-950 bg-blue-950 text-white" : count > 0 ? "border-orange-200 bg-orange-50 text-orange-700" : "border-slate-200 text-slate-500"}`}>
                <span>FY{fiscalYear}</span>
                <span className="text-[16px] font-semibold">{count}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by state">
        {FILTERS.map((x) => {
          const n = x === "All" ? c.signals.length : c.signals.filter((s) => badgeLabel(s) === x).length;
          const on = x === filter;
          const qs = new URLSearchParams({ fy: String(c.fy), ...(x === "All" ? {} : { filter: x }) });
          return (
            <Link key={x} href={`${base}/signals?${qs}`} aria-current={on ? "true" : undefined}
              className={`rounded-full border px-3 py-1 text-sm ${focus} ${on ? "border-blue-950 bg-blue-950 text-white" : "border-slate-300 bg-white hover:border-blue-600"}`}>
              {x} <span className="tabular-nums">({n})</span>
            </Link>
          );
        })}
      </div>
      <div className="space-y-4">
        {shown.length === 0 && <p className="text-sm text-slate-500">No rules in this state for FY{c.fy}.</p>}
        {shown.map((r) => <SignalCard key={r.id} r={r} href={`${base}/evidence/${r.id}?fy=${c.fy}`} />)}
      </div>
      <Disclaimer />
    </AppShell>
  );
}
