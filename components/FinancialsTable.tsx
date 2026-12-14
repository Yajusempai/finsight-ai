import type { CompanyFinancials, DataPoint, MetricKey } from "@/lib/types";
import { CONCEPTS } from "@/lib/sec/concepts";

const ROWS: MetricKey[] = ["revenue", "grossProfit", "operatingIncome", "netIncome", "totalAssets", "totalLiabilities", "operatingCashFlow"];

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

function Cell({ dp }: { dp: DataPoint | null }) {
  if (!dp) return <span className="text-slate-400" title="Not reported in the 10-K for this period. Not estimated.">Not reported</span>;
  if (dp.basis === "calculated") {
    return (
      <span title={`Calculated: ${dp.formula}`}>
        {usd.format(dp.value)} <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] font-medium text-amber-800">CALC</span>
      </span>
    );
  }
  const s = dp.source;
  return (
    <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-blue-700 hover:underline"
       title={`${s.taxonomy}:${s.tag} · ${s.form} filed ${s.filed} · period ${s.start ?? ""}${s.start ? " – " : ""}${s.end}`}>
      {usd.format(dp.value)}
    </a>
  );
}

export function FinancialsTable({ data }: { data: CompanyFinancials }) {
  const years = data.years.slice(-5);
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-slate-600">
          <tr>
            <th className="px-4 py-2 font-medium">Reported (USD)</th>
            {years.map((y) => (
              <th key={y.end} className="px-4 py-2 text-right font-medium">
                FY{y.fiscalYear}
                <div className="text-xs font-normal text-slate-400">ended {y.end}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((k) => (
            <tr key={k} className="border-t border-slate-100">
              <td className="px-4 py-2 font-medium">{CONCEPTS[k].label}</td>
              {years.map((y) => (
                <td key={y.end} className="px-4 py-2 text-right tabular-nums"><Cell dp={y.values[k]} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
