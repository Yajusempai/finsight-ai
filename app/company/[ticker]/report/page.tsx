import { Suspense } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { withCompany } from "@/components/CompanyPage";
import { PrintButton } from "@/components/PrintButton";
import { badgeLabel, button, card, Disclaimer, Overline, Skeleton, StatusBadge } from "@/components/ui";
import type { LoadedCompany } from "@/lib/company";
import { templateGenerator } from "@/lib/report/template";

export default function ReportPage({ params, searchParams }: PageProps<"/company/[ticker]/report">) {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton /></div>}>
      {withCompany(params, searchParams, (c) => <Report c={c} />)}
    </Suspense>
  );
}

async function Report({ c }: { c: LoadedCompany }) {
  if (c.fy === null) return null;
  const report = await templateGenerator.generate({ company: c.data, ratios: c.ratios, signals: c.signals, fiscalYear: c.fy });
  const triggered = c.signals.filter((s) => s.status === "triggered");
  const base = `/company/${c.ticker}`;
  return (
    <AppShell c={c} active="report" path="/report">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Overline>Research Report</Overline>
          <h1 className="text-[28px] font-bold text-blue-950">{report.title}</h1>
          <p className="text-[13px] text-slate-500">
            Generated from SEC 10-K data with fixed templates and the calculated ratios and rule results. No figures are written by AI.
          </p>
        </div>
        <PrintButton className={`${button("secondary")} print:hidden`} />
      </header>
      <article className={`${card} space-y-6`}>
        {report.sections.map((s) => (
          <section key={s.id} aria-labelledby={`report-${s.id}`}>
            <h2 id={`report-${s.id}`} className="text-[20px] font-semibold text-blue-950">{s.title}</h2>
            {s.paragraphs.map((p) => <p key={p} className="mt-2 leading-relaxed">{p}</p>)}
            {s.bullets.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5">{s.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
            )}
            {s.id === "risks" && triggered.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2 print:hidden">
                {triggered.map((t) => (
                  <li key={t.id}>
                    <Link href={`${base}/evidence/${t.id}?fy=${c.fy}`} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm hover:border-blue-600">
                      <StatusBadge label={badgeLabel(t)} /> {t.title} evidence →
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>
      <Disclaimer />
    </AppShell>
  );
}
