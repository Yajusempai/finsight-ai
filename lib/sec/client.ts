import type { CompanyFactsJson } from "./normalize";

export class SecError extends Error {
  constructor(
    public kind: "config" | "not_found" | "upstream",
    message: string,
  ) {
    super(message);
  }
}

function userAgent(): string {
  const ua = process.env.SEC_USER_AGENT?.trim();
  if (!ua) throw new SecError("config", "SEC_USER_AGENT is not set. Add it with a contact email to .env.local, or to the environment variables of your deployment.");
  return ua;
}

async function secJson<T>(url: string): Promise<T> {
  const headers = { "User-Agent": userAgent(), Accept: "application/json" };
  let res: Response;
  try {
    res = await fetch(url, { headers });
  } catch (e) {
    throw new SecError("upstream", `Could not reach SEC EDGAR (${(e as Error).message}).`);
  }
  if (res.status === 404) throw new SecError("not_found", "SEC has no data at this address.");
  if (!res.ok) throw new SecError("upstream", `SEC EDGAR returned HTTP ${res.status}.`);
  return (await res.json()) as T;
}

/** Normalise user input to SEC's ticker format (class shares use "-", e.g. BRK-B). Returns null if invalid. */
export function cleanTicker(input: string): string | null {
  const t = input.trim().toUpperCase().replace(/\./g, "-");
  return /^[A-Z][A-Z0-9-]{0,9}$/.test(t) ? t : null;
}

type TickerFile = Record<string, { cik_str: number; ticker: string; title: string }>;

export async function lookupTicker(ticker: string): Promise<{ cik: number; ticker: string; title: string } | null> {
  const all = await secJson<TickerFile>("https://www.sec.gov/files/company_tickers.json");
  const hit = Object.values(all).find((c) => c.ticker.toUpperCase() === ticker);
  return hit ? { cik: hit.cik_str, ticker: hit.ticker, title: hit.title } : null;
}

export function fetchCompanyFacts(cik: number): Promise<CompanyFactsJson> {
  const padded = String(cik).padStart(10, "0");
  return secJson<CompanyFactsJson>(`https://data.sec.gov/api/xbrl/companyfacts/CIK${padded}.json`);
}
