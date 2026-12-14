import { cleanTicker } from "@/lib/sec/client";
import { getCompanyFinancials } from "@/lib/sec/data";

const STATUS = { not_found: 404, config: 500, upstream: 502 } as const;

export async function GET(_req: Request, ctx: RouteContext<"/api/company/[ticker]">) {
  const ticker = cleanTicker((await ctx.params).ticker);
  if (!ticker) return Response.json({ error: "Invalid ticker" }, { status: 400 });
  const res = await getCompanyFinancials(ticker);
  return res.ok ? Response.json(res.data) : Response.json({ error: res.message }, { status: STATUS[res.kind] });
}
