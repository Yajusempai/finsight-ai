import { TickerSearch } from "@/components/TickerSearch";

export default function Home() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-blue-950">Beyond Financial Ratios.</h1>
        <p className="mt-1 text-slate-600">Discover what the numbers hide — with every signal traced back to the SEC filing.</p>
      </div>
      <TickerSearch />
    </div>
  );
}
