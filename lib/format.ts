const compact = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });
const millions = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export const usd = (v: number) => compact.format(v);
export const usdMillions = (v: number) => millions.format(v / 1e6);
const minus = (s: string) => s.replace("-", "−");
export const pct = (v: number) => minus(`${(v * 100).toFixed(1)}%`);
export const signedPct = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(1)}%`;

export function fmt(v: number | null, format: "percent" | "multiple" | "points"): string {
  if (v === null) return "—";
  if (format === "multiple") return minus(`${v.toFixed(2)}×`);
  if (format === "points") return `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(1)}pt`;
  return pct(v);
}
