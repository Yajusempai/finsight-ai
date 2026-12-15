"use client";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const compact = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

/** Revenue vs operating cash flow per fiscal year. Missing values are left as gaps, not zeros. */
export function TrendChart({ rows }: { rows: { fy: string; revenue: number | null; ocf: number | null }[] }) {
  return (
    <div className="h-64" role="img" aria-label="Revenue and operating cash flow by fiscal year">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} barGap={4}>
          <CartesianGrid vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="fy" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis tickFormatter={(v: number) => compact.format(v)} tickLine={false} axisLine={false} fontSize={12} width={64} />
          <Tooltip formatter={(v) => (typeof v === "number" ? compact.format(v) : "Not reported")} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="revenue" name="Revenue" fill="#2563EB" radius={[4, 4, 0, 0]} />
          <Bar dataKey="ocf" name="Operating Cash Flow" fill="#14B8A6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
