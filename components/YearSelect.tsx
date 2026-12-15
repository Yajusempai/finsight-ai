"use client";
import { useRouter } from "next/navigation";

export function YearSelect({ years, value, href }: { years: number[]; value: number; href: string }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-slate-500">Fiscal year</span>
      <select
        value={value}
        onChange={(e) => router.push(`${href}?fy=${e.target.value}`)}
        className="rounded-md border border-slate-300 bg-white px-2 py-1 tabular-nums focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        {years.map((fy) => <option key={fy} value={fy}>FY{fy}</option>)}
      </select>
    </label>
  );
}
