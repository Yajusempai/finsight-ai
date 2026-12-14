import { RATIO_META, type RatioKey, type RatioValue, type YearRatios } from "@/lib/metrics/ratios";

const pct = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
const KEYS = Object.keys(RATIO_META) as RatioKey[];

function Cell({ k, r }: { k: RatioKey; r: RatioValue }) {
  if (r.value === null) {
    const label = r.reason?.startsWith("N/M") ? "N/M" : "—";
    return <span className="text-slate-400" title={r.reason}>{label}</span>;
  }
  const text = RATIO_META[k].format === "percent" ? pct.format(r.value) : `${r.value.toFixed(2)}×`;
  return <span title={r.formula}>{text}</span>;
}

// Temporary layout: the final dashboard follows the Figma design (Stage 4).
export function RatioTable({ rows }: { rows: YearRatios[] }) {
  const years = rows.slice(-5);
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-slate-600">
          <tr>
            <th className="px-4 py-2 font-medium">Calculated</th>
            {years.map((y) => (
              <th key={y.end} className="px-4 py-2 text-right font-medium">FY{y.fiscalYear}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {KEYS.map((k) => (
            <tr key={k} className="border-t border-slate-100">
              <td className="px-4 py-2 font-medium" title={RATIO_META[k].formula}>{RATIO_META[k].label}</td>
              {years.map((y) => (
                <td key={y.end} className="px-4 py-2 text-right tabular-nums"><Cell k={k} r={y.ratios[k]} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
