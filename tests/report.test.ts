import { describe, expect, it } from "vitest";
import { evaluateRules } from "../lib/flags/rules";
import { computeRatios } from "../lib/metrics/ratios";
import { templateGenerator } from "../lib/report/template";
import { fin, year } from "./helpers";

// Synthetic numbers, chosen so the expected text can be checked by hand.
const f = fin([
  year(2023, { revenue: 1000, netIncome: 100, operatingCashFlow: 200, operatingIncome: 200, currentAssets: 500, currentLiabilities: 400, totalLiabilities: 600, equity: 400, totalAssets: 1000 }),
  year(2024, { revenue: 1200, netIncome: 130, operatingCashFlow: 150, operatingIncome: 204, currentAssets: 450, currentLiabilities: 500, totalLiabilities: 700, equity: 400, totalAssets: 1100 }),
]);
const ratios = computeRatios(f);
const signals = evaluateRules(f, ratios).filter((s) => s.fiscalYear === 2024);
const report = await templateGenerator.generate({ company: f, ratios, signals, fiscalYear: 2024 });
const text = (id: string) => {
  const s = report.sections.find((x) => x.id === id)!;
  return [...s.paragraphs, ...s.bullets].join("\n");
};

describe("templateGenerator", () => {
  it("has the six required sections in order", () => {
    expect(report.sections.map((s) => s.title)).toEqual([
      "Executive Summary", "Financial Performance", "Profitability Analysis", "Liquidity Analysis", "Financial Risks", "Further Due Diligence Questions",
    ]);
    expect(report.generatedBy).toBe("template");
  });

  it("uses the computed numbers", () => {
    expect(text("summary")).toContain("revenue of $1.2K (+20.0% year on year)");
    expect(text("profitability")).toContain("Operating margin was 17.0%, down 3.0pt");
    expect(text("liquidity")).toContain("current ratio was 0.90×");
    expect(text("risks")).toContain("Debt-to-equity (total liabilities ÷ equity) was 1.75×.");
  });

  it("lists triggered signals and turns their checks into questions", () => {
    // revenue +20%, OCF −25%, NI +30%, op margin −3pt; D/E 1.50→1.75× is below both leverage thresholds
    expect(text("summary")).toMatch(/3 of 5 rules triggered for FY2024 \(2 Review, 1 Watch\)/);
    expect(text("risks")).toContain("Cash Flow Divergence (Review)");
    expect(text("questions")).toContain("Cash Flow Divergence: review the receivables and inventory build-up.");
  });

  it("says 'not reported' instead of inventing values", () => {
    expect(text("profitability")).toContain("Gross profit margin: not available");
  });

  it("never uses verdict words", () => {
    const all = report.sections.map((s) => [...s.paragraphs, ...s.bullets].join(" ")).join(" ");
    expect(all).not.toMatch(/\bfraud(ulent)? (was|is) (found|detected)|manipulat|misconduct|risk score/i);
  });

  it("rejects a fiscal year that is not in the data", async () => {
    await expect(templateGenerator.generate({ company: f, ratios, signals, fiscalYear: 1999 })).rejects.toThrow();
  });
});
