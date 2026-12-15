import { TickerSearch } from "@/components/TickerSearch";
import { Disclaimer } from "@/components/ui";

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="bg-blue-950 px-8 py-4">
        <span className="text-lg font-bold text-white">FinSight AI</span>
        <span className="ml-3 text-sm text-blue-200">Red Flag Intelligence</span>
      </header>
      <main className="mx-auto max-w-[1136px] space-y-8 px-8 py-20">
        <div>
          <h1 className="text-[40px] font-bold leading-[1.2] text-blue-950">Beyond Financial Ratios.<br />Discover What the Numbers Hide.</h1>
          <p className="mt-3 max-w-xl text-slate-500">
            FinSight AI checks a company&apos;s 10-K data from SEC EDGAR for patterns worth a closer look, and shows the numbers,
            formulas and filings behind every signal.
          </p>
        </div>
        <TickerSearch />
        <Disclaimer />
      </main>
    </div>
  );
}
