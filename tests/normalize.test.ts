import { describe, expect, it } from "vitest";
import { normalizeCompanyFacts, type CompanyFactsJson, type RawFact } from "../lib/sec/normalize";

// Synthetic test data in the shape of SEC companyfacts JSON. Numbers are made up, not real filings.
type F = Partial<RawFact> & Pick<RawFact, "end" | "val" | "accn" | "fy" | "filed">;
const fact = (f: F): RawFact => ({ form: "10-K", fp: "FY", ...f });
const yr = (y: number) => ({ start: `${y - 1}-10-01`, end: `${y}-09-30` }); // Sep fiscal year end

const K2022 = "0000000001-22-000001";
const K2023 = "0000000001-23-000001";
const K2024 = "0000000001-24-000001";

function fixture(): CompanyFactsJson {
  return {
    cik: 1234,
    entityName: "Test Corp",
    facts: {
      "us-gaap": {
        // Tag switch: FY2022 only under the old tag, FY2023+ under the ASC 606 tag.
        SalesRevenueNet: { units: { USD: [fact({ ...yr(2022), val: 100, accn: K2022, fy: 2022, filed: "2022-11-01" })] } },
        RevenueFromContractWithCustomerExcludingAssessedTax: {
          units: {
            USD: [
              fact({ ...yr(2023), val: 120, accn: K2023, fy: 2023, filed: "2023-11-01" }),
              // FY2024 10-K re-reports FY2023 (restated to 121) with fy=2024 — must not relabel the year.
              fact({ ...yr(2023), val: 121, accn: K2024, fy: 2024, filed: "2024-11-01" }),
              fact({ ...yr(2024), val: 150, accn: K2024, fy: 2024, filed: "2024-11-01" }),
              // A Q4 value inside the 10-K: must be ignored.
              fact({ start: "2024-07-01", end: "2024-09-30", val: 40, accn: K2024, fy: 2024, fp: "FY", filed: "2024-11-01" }),
              // A 10-Q: must be ignored.
              fact({ start: "2024-10-01", end: "2024-12-31", val: 45, accn: "q", fy: 2025, form: "10-Q", filed: "2025-02-01" }),
            ],
          },
        },
        NetIncomeLoss: {
          units: {
            USD: [
              fact({ ...yr(2023), val: 20, accn: K2023, fy: 2023, filed: "2023-11-01" }),
              fact({ ...yr(2024), val: 25, accn: K2024, fy: 2024, filed: "2024-11-01" }),
            ],
          },
        },
        Assets: {
          units: {
            USD: [
              fact({ end: "2023-09-30", val: 500, accn: K2024, fy: 2024, filed: "2024-11-01" }),
              fact({ end: "2024-09-30", val: 600, accn: K2024, fy: 2024, filed: "2024-11-01" }),
            ],
          },
        },
        // No "Liabilities" tag: total liabilities must be derived and marked calculated.
        LiabilitiesAndStockholdersEquity: { units: { USD: [fact({ end: "2024-09-30", val: 600, accn: K2024, fy: 2024, filed: "2024-11-01" })] } },
        StockholdersEquity: { units: { USD: [fact({ end: "2024-09-30", val: 200, accn: K2024, fy: 2024, filed: "2024-11-01" })] } },
      },
    },
  };
}

describe("normalizeCompanyFacts", () => {
  const out = normalizeCompanyFacts(fixture(), "test");
  const byFy = Object.fromEntries(out.years.map((y) => [y.fiscalYear, y]));

  it("pads CIK and keeps identity", () => {
    expect(out.cik).toBe("0000001234");
    expect(out.ticker).toBe("TEST");
    expect(out.name).toBe("Test Corp");
  });

  it("labels fiscal years from the original filing, oldest first", () => {
    expect(out.years.map((y) => [y.fiscalYear, y.end])).toEqual([
      [2022, "2022-09-30"],
      [2023, "2023-09-30"],
      [2024, "2024-09-30"],
    ]);
  });

  it("follows a revenue tag switch and records which tag was used", () => {
    const r22 = byFy[2022].values.revenue;
    expect(r22).toMatchObject({ basis: "reported", value: 100, source: { tag: "SalesRevenueNet" } });
    expect(byFy[2024].values.revenue).toMatchObject({ value: 150, source: { tag: "RevenueFromContractWithCustomerExcludingAssessedTax" } });
  });

  it("uses the latest filing for restated periods", () => {
    expect(byFy[2023].values.revenue).toMatchObject({ value: 121, source: { accn: K2024, filed: "2024-11-01" } });
  });

  it("ignores quarterly values and 10-Qs", () => {
    expect(out.years).toHaveLength(3);
    expect(byFy[2024].values.revenue?.value).toBe(150);
  });

  it("matches balance sheet items by period end", () => {
    expect(byFy[2024].values.totalAssets?.value).toBe(600);
    expect(byFy[2023].values.totalAssets?.value).toBe(500);
    expect(byFy[2022].values.totalAssets).toBeNull();
  });

  it("returns null for unreported items instead of estimating", () => {
    expect(byFy[2024].values.grossProfit).toBeNull();
    expect(byFy[2022].values.netIncome).toBeNull();
  });

  it("derives total liabilities when not reported and marks it calculated", () => {
    const l = byFy[2024].values.totalLiabilities;
    expect(l).toMatchObject({ basis: "calculated", value: 400 });
    expect(l?.basis === "calculated" && l.inputs.map((i) => i.tag)).toEqual(["LiabilitiesAndStockholdersEquity", "StockholdersEquity"]);
    expect(byFy[2023].values.totalLiabilities).toBeNull(); // inputs missing → stays null
  });

  it("links each value to its EDGAR filing", () => {
    const r = byFy[2024].values.revenue;
    expect(r?.basis === "reported" && r.source.url).toBe("https://www.sec.gov/Archives/edgar/data/1234/000000000124000001/");
  });
});
