import Form from "next/form";
import Link from "next/link";

export const SUPPORTED_TICKERS = ["AAPL", "MSFT", "NVDA", "TSLA", "AMZN"];

export function TickerSearch() {
  return (
    <div className="space-y-3">
      <Form action="/company" className="flex gap-2">
        <label htmlFor="ticker" className="sr-only">Ticker</label>
        <input
          id="ticker"
          name="ticker"
          required
          placeholder="Enter a US ticker, e.g. AAPL"
          className="w-72 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        />
        <button className="rounded-md bg-blue-950 px-4 py-2 text-sm font-medium text-white hover:bg-blue-900">Analyze</button>
      </Form>
      <div className="flex flex-wrap gap-2 text-sm">
        {SUPPORTED_TICKERS.map((t) => (
          <Link key={t} href={`/company/${t}`} className="rounded-full border border-slate-300 bg-white px-3 py-1 hover:border-blue-600">
            {t}
          </Link>
        ))}
      </div>
    </div>
  );
}
