import type { RuleResult } from "../flags/rules";
import type { YearRatios } from "../metrics/ratios";
import type { CompanyFinancials } from "../types";

/** Everything a report may draw on. All numbers are already computed deterministically. */
export interface ReportInput {
  company: CompanyFinancials;
  ratios: YearRatios[];
  signals: RuleResult[]; // rule results for `fiscalYear`
  fiscalYear: number;
}

export interface ReportSection {
  id: "summary" | "performance" | "profitability" | "liquidity" | "risks" | "questions";
  title: string;
  paragraphs: string[];
  bullets: string[];
}

export interface Report {
  title: string;
  fiscalYear: number;
  generatedBy: string; // "template" today; an LLM generator would name its model
  sections: ReportSection[];
}

/**
 * Swap point for a future LLM writer: it receives the same computed input and must not
 * introduce numbers of its own. The MVP uses `templateGenerator`.
 */
export interface ReportGenerator {
  generate(input: ReportInput): Promise<Report>;
}
