import { cacheLife } from "next/cache";
import type { CompanyFinancials } from "../types";
import { fetchCompanyFacts, fetchTickerList, lookupTicker, searchListings, SecError, type Listing } from "./client";
import { normalizeCompanyFacts } from "./normalize";

export type FinancialsResult =
  | { ok: true; data: CompanyFinancials }
  | { ok: false; kind: SecError["kind"]; message: string };

/**
 * Ticker → normalised annual financials. Successful results are cached for a day so we stay well under
 * SEC's 10 req/s limit and don't re-download the multi-MB companyfacts file; failures only for seconds.
 * Failures are returned, not thrown: errors thrown inside "use cache" lose their message in production.
 */
export async function getCompanyFinancials(ticker: string): Promise<FinancialsResult> {
  "use cache";
  try {
    const company = await lookupTicker(ticker);
    if (!company) throw new SecError("not_found", `${ticker} is not in SEC's company ticker list.`);
    const data = normalizeCompanyFacts(await fetchCompanyFacts(company.cik), company.ticker);
    cacheLife("days");
    return { ok: true, data };
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    if (e instanceof SecError) return { ok: false, kind: e.kind, message: e.message };
    return { ok: false, kind: "upstream", message: "Unexpected error while reading SEC data." };
  }
}

/** Search over every company in SEC's ticker list. The list is cached for a day. */
export async function searchCompanies(query: string): Promise<Listing[]> {
  "use cache";
  cacheLife("days");
  try {
    return searchListings(await fetchTickerList(), query);
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    return [];
  }
}
