import Link from "next/link";
import type { ReactNode } from "react";
import type { LoadedCompany } from "@/lib/company";
import { focus } from "./ui";

type Nav = "overview" | "signals" | "evidence" | "report";

export function AppShell({ c, active, children, path = "" }: { c: LoadedCompany; active: Nav; children: ReactNode; path?: string }) {
  const base = `/company/${c.ticker}`;
  const q = c.fy ? `?fy=${c.fy}` : "";
  const firstEvidence = c.signals.find((s) => s.status === "triggered") ?? c.signals[0];
  const items: { key: Nav | "benchmark"; label: string; href?: string }[] = [
    { key: "overview", label: "Financial Overview", href: `${base}${q}` },
    { key: "signals", label: "Red Flag Center", href: `${base}/signals${q}` },
    { key: "evidence", label: "Evidence Explorer", href: firstEvidence ? `${base}/evidence/${firstEvidence.id}${q}` : undefined },
    { key: "report", label: "Research Report", href: `${base}/report${q}` },
    { key: "benchmark", label: "Benchmarking" }, // shortcut: stretch screen not built yet; enable when /benchmark exists
  ];
  const nav = (vertical: boolean) =>
    items.map((it) => {
      const on = it.key === active;
      const cls = `${vertical ? "block" : "inline-block"} rounded-lg px-3 py-2 text-sm ${focus} ${
        on ? "bg-white/10 font-semibold text-white" : "text-blue-100 hover:bg-white/5"
      }`;
      return it.href ? (
        <Link key={it.key} href={it.href} aria-current={on ? "page" : undefined} className={cls}>{it.label}</Link>
      ) : (
        <span key={it.key} className={`${cls} cursor-not-allowed opacity-50`} title="Coming soon">{it.label}</span>
      );
    });

  return (
    <div className="min-h-screen lg:pl-60 print:pl-0">
      <aside className="fixed inset-y-0 left-0 hidden w-60 print:hidden flex-col gap-6 bg-blue-950 p-5 lg:flex">
        <Link href="/" className={`rounded ${focus}`}>
          <div className="text-lg font-bold text-white">FinSight AI</div>
          <div className="text-xs text-blue-200">Red Flag Intelligence</div>
        </Link>
        <nav aria-label="Main" className="space-y-1">{nav(true)}</nav>
        <Link href="/" className={`mt-auto rounded-lg px-3 py-2 text-sm text-blue-100 hover:bg-white/5 ${focus}`}>+ New analysis</Link>
      </aside>
      <nav aria-label="Main" className="flex flex-wrap gap-1 bg-blue-950 p-3 lg:hidden print:hidden">
        <Link href="/" className={`mr-2 rounded px-2 py-2 text-sm font-bold text-white ${focus}`}>FinSight AI</Link>
        {nav(false)}
      </nav>

      <div className="mx-auto max-w-[1136px] space-y-6 p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="text-sm">
            <span className="font-semibold text-blue-950">{c.data.name}</span>
            <span className="text-slate-500"> · {c.ticker}</span>
          </div>
          {c.signalYears.length > 0 && (
            <div className="flex items-center gap-1 text-sm" role="group" aria-label="Fiscal year">
              <span className="mr-1 text-slate-500">Fiscal year</span>
              {[...c.signalYears].reverse().map((fy) => (
                <Link key={fy} href={`${base}${path}?fy=${fy}`} aria-current={fy === c.fy ? "true" : undefined}
                  className={`rounded-md px-2 py-1 tabular-nums ${focus} ${fy === c.fy ? "bg-blue-950 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
                  FY{fy}
                </Link>
              ))}
            </div>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
