import type { CompanyFinancials, DataPoint, MetricKey } from "@/lib/types";
import { CONCEPTS } from "@/lib/sec/concepts";
import { usd } from "@/lib/format";

function Cell({ dp }: { dp: DataPoint | null }) {
  if (!dp) return <span className="text-slate-400" title="Not reported in XBRL">—</span>;
  if (dp.basis === "calculated") {
    return (
      <span title={`Calculated: ${dp.formula}`}>
        {usd(dp.value)} <span className="ml-1 rounded bg-amber-50 px-1 text-[10px] font-semibold text-amber-700">CALC</span>
      </span>
    );
  }
  const s = dp.source;
  return (
    <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 hover:underline"
       title={`${s.taxonomy}:${s.tag} · ${s.form} filed ${s.filed} · period ${s.start ? `${s.start} – ` : ""}${s.end}`}>
      {usd(dp.value)}
    </a>
  );
}

export function FinancialsTable({ data, rows }: { data: CompanyFinancials; rows: MetricKey[] }) {
  const years = [...data.years].reverse(); // newest first, as in a 10-K
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[13px]">
        <thead className="text-left text-slate-500">
          <tr>
            <th className="sticky left-0 whitespace-nowrap bg-white py-2 pr-4 font-medium">USD</th>
            {years.map((y) => (
              <th key={y.end} className="whitespace-nowrap px-3 py-2 text-right font-medium">
                FY{y.fiscalYear}
                <div className="text-[11px] font-normal text-slate-400">ended {y.end}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((k) => (
            <tr key={k} className="border-t border-slate-100">
              <td className="sticky left-0 whitespace-nowrap bg-white py-2 pr-4 font-medium">{CONCEPTS[k].label}</td>
              {years.map((y) => (
                <td key={y.end} className="px-3 py-2 text-right tabular-nums"><Cell dp={y.values[k]} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
