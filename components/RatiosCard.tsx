"use client";
import { useState } from "react";
import { RATIO_META, type RatioKey, type YearRatios } from "@/lib/metrics/ratios";
import { fmt } from "@/lib/format";

const KEYS = Object.keys(RATIO_META) as RatioKey[];

export function RatiosCard({ rows }: { rows: YearRatios[] }) {
  const [formulas, setFormulas] = useState(false);
  const years = [...rows].reverse();
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[20px] font-semibold">Financial ratios <span className="text-[12px] font-normal text-slate-500">Calculated</span></h2>
        <button onClick={() => setFormulas((f) => !f)} aria-pressed={formulas}
          className="rounded-lg px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600">
          {formulas ? "Hide formulas" : "Show formulas"}
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="sticky left-0 whitespace-nowrap bg-white py-2 pr-4 font-medium">Ratio</th>
              {years.map((y) => <th key={y.end} className="whitespace-nowrap px-3 py-2 text-right font-medium">FY{y.fiscalYear}</th>)}
            </tr>
          </thead>
          <tbody>
            {KEYS.map((k) => (
              <tr key={k} className="border-t border-slate-100">
                <td className="sticky left-0 whitespace-nowrap bg-white py-2 pr-4">
                  <div className="font-medium">{RATIO_META[k].label}</div>
                  {formulas && <div className="text-[12px] text-slate-500">{RATIO_META[k].formula}</div>}
                </td>
                {years.map((y) => {
                  const r = y.ratios[k];
                  const text = r.value === null ? (r.reason?.startsWith("N/M") ? "N/M" : "—") : fmt(r.value, RATIO_META[k].format);
                  return <td key={y.end} className={`px-3 py-2 text-right tabular-nums ${r.value === null ? "text-slate-400" : ""}`} title={r.reason ?? r.formula}>{text}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
