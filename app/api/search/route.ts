import { searchCompanies } from "@/lib/sec/data";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 60);
  const results = await searchCompanies(q);
  return Response.json(results.map(({ ticker, title }) => ({ ticker, title })));
}
