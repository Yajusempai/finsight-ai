"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cleanTicker } from "@/lib/sec/client";

export const SUPPORTED_TICKERS = ["AAPL", "MSFT", "NVDA", "TSLA", "AMZN"];
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export function TickerSearch() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <form
        action="/company"
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const raw = String(new FormData(e.currentTarget).get("ticker") ?? "");
          const t = cleanTicker(raw);
          if (!t) return setError(`"${raw}" is not a valid US ticker. Try AAPL, MSFT or BRK-B.`);
          setError(null);
          router.push(`/company/${t}`);
        }}
      >
        <label htmlFor="ticker" className="sr-only">Ticker</label>
        <input id="ticker" name="ticker" required placeholder="Enter a US ticker, e.g. AAPL" aria-invalid={!!error} aria-describedby={error ? "ticker-error" : undefined}
          className={`w-80 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm ${focus}`} />
        <button className={`rounded-lg bg-blue-950 px-4 py-2 text-sm font-medium text-white hover:bg-blue-900 ${focus}`}>Analyze</button>
      </form>
      {error && <p id="ticker-error" role="alert" className="max-w-md rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-[13px] text-orange-700">{error}</p>}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-500">Supported:</span>
        {SUPPORTED_TICKERS.map((t) => (
          <Link key={t} href={`/company/${t}`} className={`rounded-full border border-slate-300 bg-white px-3 py-1 hover:border-blue-600 ${focus}`}>{t}</Link>
        ))}
      </div>
    </div>
  );
}
