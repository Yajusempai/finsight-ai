import type { ReactNode } from "react";
import { loadCompany, type LoadedCompany } from "@/lib/company";
import { MessageCard } from "./ui";

export async function withCompany(
  params: Promise<{ ticker: string }>,
  searchParams: Promise<Record<string, string | string[] | undefined>>,
  render: (c: LoadedCompany) => ReactNode,
) {
  const [{ ticker }, sp] = await Promise.all([params, searchParams]);
  const c = await loadCompany(ticker, sp.fy);
  if (!c.ok) {
    if (c.kind === "invalid") return <div className="p-8"><MessageCard title="Invalid ticker" body={c.message} /></div>;
    if (c.kind === "not_found") return <div className="p-8"><MessageCard title={`${c.ticker} not found`} body={c.message} /></div>;
    if (c.kind === "config") return <div className="p-8"><MessageCard title="Setup needed" body={c.message} /></div>;
    return <div className="p-8"><MessageCard title="Couldn't load SEC data" body={c.message} retry /></div>;
  }
  if (c.data.years.length === 0) {
    return <div className="p-8"><MessageCard title={`No annual data for ${c.ticker}`} body="No 10-K financial data was found in SEC XBRL filings." /></div>;
  }
  return render(c);
}
