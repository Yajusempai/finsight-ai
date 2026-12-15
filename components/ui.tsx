import Link from "next/link";
import type { ReactNode } from "react";
import type { RuleResult } from "@/lib/flags/rules";

export const card = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
export const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const BUTTON = {
  primary: "bg-blue-950 text-white hover:bg-blue-900",
  secondary: "border border-slate-300 bg-white text-slate-900 hover:border-blue-600",
  ghost: "text-blue-600 hover:bg-blue-50",
};
export const button = (variant: keyof typeof BUTTON = "primary") =>
  `inline-flex items-center gap-1 rounded-lg px-4 py-2 text-sm font-medium ${BUTTON[variant]} ${focus}`;

const BADGE = {
  Review: { cls: "text-orange-700 bg-orange-50 border-orange-200", dot: "bg-orange-700" },
  Watch: { cls: "text-amber-700 bg-amber-50 border-amber-200", dot: "bg-amber-700" },
  "Not triggered": { cls: "text-emerald-700 bg-emerald-50 border-emerald-200", dot: "border border-emerald-700" },
  "Cannot evaluate": { cls: "text-slate-500 bg-slate-100 border-slate-300 border-dashed", dot: "border border-slate-500" },
};
export type BadgeLabel = keyof typeof BADGE;

export const badgeLabel = (r: RuleResult): BadgeLabel =>
  r.status === "triggered" ? r.level : r.status === "clear" ? "Not triggered" : "Cannot evaluate";

/** State is shown by label + filled/outline dot (+ dashed border), never colour alone. */
export function StatusBadge({ label }: { label: BadgeLabel }) {
  const b = BADGE[label];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold ${b.cls}`}>
      <span aria-hidden className={`size-2 rounded-full ${b.dot}`} />
      {label}
    </span>
  );
}

export function Disclaimer() {
  return (
    <p className="text-[12px] text-slate-500">
      Signals are prompts for further review, not conclusions about fraud or financial distress.
    </p>
  );
}

export function Overline({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">{children}</p>;
}

export function MessageCard({ title, body, retry }: { title: string; body: string; retry?: boolean }) {
  return (
    <div className={`${card} max-w-xl`}>
      <h1 className="text-[20px] font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-slate-600">{body}</p>
      <div className="mt-4 flex gap-2">
        {/* A plain reload: the failed result is only cached for seconds. */}
        {retry && <a href="" className={button("primary")}>Retry</a>}
        <Link href="/" className={button("secondary")}>Search another company</Link>
      </div>
    </div>
  );
}

export function Skeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <p className="text-sm text-slate-500">Loading SEC filings…</p>
      <div className="h-10 w-80 animate-pulse rounded-lg bg-slate-200" />
      <div className="grid gap-6 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200" />)}
      </div>
      <div className="h-72 animate-pulse rounded-xl bg-slate-200" />
    </div>
  );
}
