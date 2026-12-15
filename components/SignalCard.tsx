import Link from "next/link";
import type { RuleResult } from "@/lib/flags/rules";
import { fmt } from "@/lib/format";
import { badgeLabel, button, StatusBadge } from "./ui";

export function SignalCard({ r, href }: { r: RuleResult; href: string }) {
  const na = r.status === "insufficient_data";
  return (
    <article className={`rounded-xl border bg-white p-5 shadow-sm ${na ? "border-dashed border-slate-300" : "border-slate-200"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[16px] font-semibold">{r.title}</h2>
        <StatusBadge label={badgeLabel(r)} />
      </div>
      <p className="mt-1 text-[12px] text-slate-500">Rule: {r.condition}</p>
      {r.status === "triggered" && <p className="mt-3 text-sm">{r.message}</p>}
      {r.status === "clear" && <p className="mt-3 text-sm text-slate-500">Condition not met for FY{r.fiscalYear}.</p>}
      {na && <p className="mt-3 text-sm text-slate-500">{r.reason}</p>}
      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        {r.evidence.slice(0, 3).map((e) => (
          <div key={e.label} className="rounded-lg bg-slate-50 px-3 py-2">
            <dt className="text-[12px] text-slate-500">{e.label}</dt>
            <dd className="text-[16px] font-semibold tabular-nums">{fmt(e.value, e.format)}</dd>
          </div>
        ))}
        {r.comparison && r.evidence.length < 3 && (
          <div className="rounded-lg bg-slate-50 px-3 py-2">
            <dt className="text-[12px] text-slate-500">{r.comparison.label}</dt>
            <dd className="text-[16px] font-semibold tabular-nums">{fmt(r.comparison.value, r.comparison.format)}</dd>
          </div>
        )}
      </dl>
      {r.status !== "clear" && (
        <div className="mt-4">
          <Link href={href} className={button(na ? "secondary" : "primary")}>{na ? "See missing data" : "View evidence →"}</Link>
        </div>
      )}
    </article>
  );
}
