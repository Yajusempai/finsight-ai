"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cleanTicker } from "@/lib/sec/client";

export const EXAMPLE_TICKERS = ["AAPL", "MSFT", "NVDA", "TSLA", "AMZN"];
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

type Match = { ticker: string; title: string };

export function TickerSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!query.trim()) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : []))
        .then((m: Match[]) => { setMatches(m); setActive(-1); })
        .catch(() => {});
    }, 150);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [query]);

  const go = (ticker: string) => {
    setOpen(false);
    router.push(`/company/${ticker}`);
  };

  const submit = () => {
    if (active >= 0 && matches[active]) return go(matches[active].ticker);
    const exact = matches.find((m) => m.ticker === query.trim().toUpperCase().replace(/\./g, "-"));
    if (exact) return go(exact.ticker);
    if (matches.length === 1) return go(matches[0].ticker);
    const t = cleanTicker(query);
    if (!t) return setError(`No US-listed company matches "${query}". Try a ticker or a company name.`);
    setError(null);
    go(t);
  };

  const showList = open && query.trim() !== "" && matches.length > 0;

  return (
    <div className="space-y-4">
      <form
        action="/company"
        className="flex flex-wrap gap-2"
        onSubmit={(e) => { e.preventDefault(); submit(); }}
      >
        <div className="relative">
          <label htmlFor="ticker" className="sr-only">Company or ticker</label>
          <input
            id="ticker" name="ticker" required autoComplete="off"
            placeholder="Search a US company or ticker"
            role="combobox" aria-expanded={showList} aria-controls="ticker-options" aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `ticker-option-${active}` : undefined}
            aria-invalid={!!error} aria-describedby={error ? "ticker-error" : undefined}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); setError(null); }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 100)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, matches.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
              if (e.key === "Escape") setOpen(false);
            }}
            className={`w-96 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm ${focus}`}
          />
          {showList && (
            <ul id="ticker-options" role="listbox" className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
              {matches.map((m, i) => (
                <li
                  key={m.ticker} id={`ticker-option-${i}`} role="option" aria-selected={i === active}
                  onMouseDown={(e) => { e.preventDefault(); go(m.ticker); }}
                  onMouseEnter={() => setActive(i)}
                  className={`flex cursor-pointer items-baseline gap-3 px-3 py-2 text-sm ${i === active ? "bg-blue-50" : ""}`}
                >
                  <span className="w-16 shrink-0 font-semibold tabular-nums">{m.ticker}</span>
                  <span className="truncate text-slate-600">{m.title}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button className={`rounded-lg bg-blue-950 px-4 py-2 text-sm font-medium text-white hover:bg-blue-900 ${focus}`}>Analyze</button>
      </form>
      {error && <p id="ticker-error" role="alert" className="max-w-md rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-[13px] text-orange-700">{error}</p>}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-500">Examples:</span>
        {EXAMPLE_TICKERS.map((t) => (
          <Link key={t} href={`/company/${t}`} className={`rounded-full border border-slate-300 bg-white px-3 py-1 hover:border-blue-600 ${focus}`}>{t}</Link>
        ))}
      </div>
    </div>
  );
}
