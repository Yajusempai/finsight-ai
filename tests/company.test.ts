import { describe, expect, it, vi } from "vitest";
import { fin, year } from "./helpers";

// Synthetic data; the SEC loader is replaced so no network or Next cache is involved.
vi.mock("../lib/sec/data", () => ({
  getCompanyFinancials: async () => ({
    ok: true,
    data: fin([year(2022, { revenue: 100, operatingCashFlow: 50 }), year(2023, { revenue: 110, operatingCashFlow: 40 }), year(2024, { revenue: 120, operatingCashFlow: 45 })]),
  }),
}));
const { loadCompany, byStatus } = await import("../lib/company");

describe("loadCompany", () => {
  it("defaults to the newest fiscal year that has signals", async () => {
    const c = await loadCompany("t");
    expect(c.ok && [c.fy, c.signalYears, c.signals.length]).toEqual([2024, [2024, 2023], 5]);
  });
  it("honours a valid ?fy= and ignores an invalid one", async () => {
    const a = await loadCompany("T", "2023");
    const b = await loadCompany("T", "1999");
    expect(a.ok && a.fy).toBe(2023);
    expect(b.ok && b.fy).toBe(2024);
  });
  it("sorts Review → Watch → Not triggered → Cannot evaluate", async () => {
    const c = await loadCompany("T", "2023");
    if (!c.ok) throw new Error();
    const order = [...c.signals].sort(byStatus).map((s) => (s.status === "triggered" ? s.level : s.status));
    expect(order).toEqual([...order].sort((x, y) => ["Review", "Watch", "clear", "insufficient_data"].indexOf(x) - ["Review", "Watch", "clear", "insufficient_data"].indexOf(y)));
    expect(order[0]).toBe("Review"); // FY2023: revenue up, cash flow down
  });
  it("rejects an invalid ticker before calling SEC", async () => {
    expect(await loadCompany("../x")).toMatchObject({ ok: false, kind: "invalid" });
  });
});

describe("triggeredByYear", () => {
  it("counts triggered rules for every year, newest first", async () => {
    const { loadCompany } = await import("../lib/company");
    const c = await loadCompany("T");
    // FY2023: revenue up, OCF down → cash flow divergence; FY2024 recovers
    expect(c.ok && c.triggeredByYear.map((y) => y.fiscalYear)).toEqual([2024, 2023]);
    expect(c.ok && c.triggeredByYear.find((y) => y.fiscalYear === 2023)!.count).toBeGreaterThan(0);
  });
});
