import { cleanTicker } from "@/lib/sec/client";

// Target of the search form (/company?ticker=...): validate, then redirect to /company/[ticker].
export function GET(req: Request) {
  const t = cleanTicker(new URL(req.url).searchParams.get("ticker") ?? "");
  return Response.redirect(new URL(t ? `/company/${t}` : "/", req.url), 303);
}
