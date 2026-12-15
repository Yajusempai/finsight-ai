import { Suspense } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { withCompany } from "@/components/CompanyPage";
import { FinancialsTable } from "@/components/FinancialsTable";
import { RatiosCard } from "@/components/RatiosCard";
import { Tabs } from "@/components/Tabs";
import { TrendChart } from "@/components/TrendChart";
import { button, card, Disclaimer, Overline, Skeleton, StatusBadge, badgeLabel } from "@/components/ui";
import { byStatus, type LoadedCompany } from "@/lib/company";
import { usd, signedPct } from "@/lib/format";
import { growth, priorYear } from "@/lib/metrics/ratios";
import type { MetricKey } from "@/lib/types";

export default function OverviewPage({ params, searchParams }: PageProps<"/company/[ticker]">) {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton /></div>}>
      {withCompany(params, searchParams, (c) => <Overview c={c} />)}
    </Suspense>
  );
}

const KPIS: [MetricKey, string][] = [
  ["revenue", "Revenue"],
  ["netIncome", "Net Income"],
  ["operatingCashFlow", "Operating Cash Flow"],
  ["totalAssets", "Total Assets"],
];

function Overview({ c }: { c: LoadedCompany }) {
  const base = `/company/${c.ticker}`;
  const q = `?fy=${c.fy}`;
  const y = c.data.years[c.yearIndex];
  const prev = priorYear(c.data.years, c.yearIndex);
  const triggered = c.signals.filter((s) => s.status === "triggered").sort(byStatus);
  const count = (label: string) => c.signals.filter((s) => badgeLabel(s) === label).length;
  const divergence = c.signals.find((s) => s.id === "cashFlowDivergence" && s.status === "triggered");

  return (
    <AppShell c={c} active="overview">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Overline>Company</Overline>
          <h1 className="text-[28px] font-bold text-blue-950">{c.data.name} ({c.ticker})</h1>
          <p className="text-[13px] text-slate-500">CIK {c.data.cik} · FY{y.fiscalYear} ended {y.end} · annual 10-K data from SEC EDGAR</p>
        </div>
        <Link href={`${base}/signals${q}`} className={button("primary")}>View all signals →</Link>
      </header>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {KPIS.map(([k, label]) => {
          const dp = y.values[k];
          const g = growth(k, y, prev, "").value;
          return (
            <div key={k} className={card}>
              <Overline>{label}</Overline>
              <div className="mt-2 text-[28px] font-bold tabular-nums" title={dp ? undefined : "Not reported in XBRL"}>{dp ? usd(dp.value) : "—"}</div>
              <div className="mt-1 text-[12px] tabular-nums text-slate-500">
                {g === null ? "YoY n/a" : <>{g >= 0 ? "▲" : "▼"} {signedPct(g)} YoY</>}
                {dp?.basis === "reported" && <span> · Reported</span>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className={`${card} lg:col-span-2`}>
          <h2 className="text-[20px] font-semibold">Revenue vs Operating Cash Flow</h2>
          {divergence && (
            <p className="mt-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-[13px] text-orange-700">
              FY{c.fy}: revenue grew while operating cash flow fell.{" "}
              <Link href={`${base}/evidence/cashFlowDivergence${q}`} className="font-semibold underline">View evidence →</Link>
            </p>
          )}
          <div className="mt-3">
            <TrendChart rows={c.data.years.slice(-5).map((yr) => ({
              fy: `FY${yr.fiscalYear}`,
              revenue: yr.values.revenue?.value ?? null,
              ocf: yr.values.operatingCashFlow?.value ?? null,
            }))} />
          </div>
        </section>

        <section className={card}>
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-semibold">Detected signals</h2>
            <Link href={`${base}/signals${q}`} className="text-sm text-blue-600 hover:underline">View all</Link>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
            {(["Review", "Watch", "Not triggered", "Cannot evaluate"] as const).map((l) => (
              <div key={l} className="flex items-center justify-between rounded-lg bg-slate-50 px-2 py-1.5">
                <dt><StatusBadge label={l} /></dt>
                <dd className="font-semibold tabular-nums">{count(l)}</dd>
              </div>
            ))}
          </dl>
          {triggered.length === 0 ? (
            <div className="mt-4 text-[13px] text-slate-500">
              <p>No signals triggered for FY{c.fy}. Rules evaluated:</p>
              <ul className="mt-1 list-disc pl-5">{c.signals.map((s) => <li key={s.id}>{s.title}</li>)}</ul>
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {triggered.slice(0, 3).map((s) => (
                <li key={s.id}>
                  <Link href={`${base}/evidence/${s.id}${q}`} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:border-blue-600">
                    <span className="font-medium">{s.title}</span>
                    <StatusBadge label={badgeLabel(s)} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <RatiosCard rows={c.ratios} />

      <section className={card}>
        <h2 className="mb-3 text-[20px] font-semibold">Financial statements <span className="text-[12px] font-normal text-slate-500">Reported · hover for XBRL tag, click to open the 10-K</span></h2>
        <Tabs label="Financial statements" tabs={[
          { label: "Income", content: <FinancialsTable data={c.data} rows={["revenue", "grossProfit", "operatingIncome", "netIncome"]} /> },
          { label: "Balance", content: <FinancialsTable data={c.data} rows={["totalAssets", "totalLiabilities", "currentAssets", "currentLiabilities", "equity", "accountsReceivable"]} /> },
          { label: "Cash Flow", content: <FinancialsTable data={c.data} rows={["operatingCashFlow"]} /> },
        ]} />
      </section>

      <Disclaimer />
    </AppShell>
  );
}
