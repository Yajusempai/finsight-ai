import { Suspense } from "react";
import Link from "next/link";
import { cleanTicker } from "@/lib/sec/client";
import { getCompanyFinancials } from "@/lib/sec/data";
import { FinancialsTable } from "@/components/FinancialsTable";
import { RatioTable } from "@/components/RatioTable";
import { computeRatios } from "@/lib/metrics/ratios";
import { evaluateRules } from "@/lib/flags/rules";
import { SignalsList } from "@/components/SignalsList";

export default function CompanyPage({ params }: PageProps<"/company/[ticker]">) {
  return (
    <Suspense fallback={<p className="text-slate-500">Loading SEC filings…</p>}>
      <Company params={params} />
    </Suspense>
  );
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6">
      <h1 className="text-lg font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-slate-600">{body}</p>
      <Link href="/" className="mt-3 inline-block text-sm text-blue-700 hover:underline">← Search another company</Link>
    </div>
  );
}

async function Company({ params }: { params: Promise<{ ticker: string }> }) {
  const ticker = cleanTicker(decodeURIComponent((await params).ticker));
  if (!ticker) return <Message title="Invalid ticker" body="Use a US ticker such as AAPL or BRK-B." />;

  const res = await getCompanyFinancials(ticker);
  if (!res.ok) {
    const title = res.kind === "not_found" ? `${ticker} not found` : "Couldn't load SEC data";
    return <Message title={title} body={res.message} />;
  }
  const data = res.data;
  const ratios = computeRatios(data);
  if (data.years.length === 0) return <Message title={`No annual data for ${ticker}`} body="No 10-K financial data was found in SEC XBRL filings." />;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs uppercase tracking-wide text-slate-500">Company</p>
        <h1 className="text-2xl font-semibold text-blue-950">{data.name} ({data.ticker})</h1>
        <p className="text-sm text-slate-500">CIK {data.cik} · annual 10-K data · hover a value for its XBRL tag, click to open the filing</p>
      </div>
      <FinancialsTable data={data} />
      <RatioTable rows={ratios} />
      <SignalsList results={evaluateRules(data, ratios)} />
    </div>
  );
}
