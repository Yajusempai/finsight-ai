# FinSight AI

FinSight AI reads a US company's 10-K data from SEC EDGAR and points out patterns in the numbers that are worth a closer look, such as revenue growing while operating cash flow falls. Every signal shows the numbers, the formula, the threshold and the filing it came from, so you can check it yourself.

The signals are prompts for further review. They are not conclusions about fraud or financial distress.

## Screens

- **Financial Overview**: KPIs, revenue vs operating cash flow, 8 ratios and the reported statements
- **Red Flag Center**: the five rules for the selected fiscal year, each marked Review, Watch, Not triggered or Cannot evaluate
- **Evidence Explorer**: why a rule fired, step by step, with the calculation and links to the 10-K
- **Research Report**: a six-section written summary that can be printed or saved as PDF

## Why it works this way

**Rules, not an LLM, decide what gets flagged.** The value of a red-flag tool is that you can trust where a number came from. Every ratio and rule is a plain TypeScript function with unit tests, so the same filing always gives the same result. The report is written from templates for the same reason. `ReportGenerator` is an interface, so an LLM can be added later to improve the wording, but it would only see numbers that were already calculated.

**Evidence first.** A flag on its own isn't very useful. Each rule result carries the metrics it used, the formula, the threshold and the XBRL tag and accession number of every input. The Evidence screen just renders that data.

**Missing data stays missing.** If a company doesn't report a value, the app shows "—" or "Cannot evaluate" with the reason. Nothing is estimated. The one derived value is total liabilities for companies that only report liabilities plus equity, and it is labelled as calculated.

**Careful wording.** Signals are labelled Review or Watch, never "risk" or "fraud". For example, a current ratio below 1.0 is not a red flag here, because large companies like Apple run below 1.0 on purpose.

## The five rules

| Rule | Fires when | Level |
| --- | --- | --- |
| Cash Flow Divergence | revenue growth > 0 and operating cash flow growth < 0 | Review |
| Receivables Outpacing Revenue | revenue growth > 0 and receivables growth − revenue growth ≥ 10pt | Review |
| Earnings Quality | net income growth > 0 and operating cash flow growth < 0 | Review |
| Leverage Increase | debt-to-equity up ≥ 0.5× or ≥ 25% year on year | Watch |
| Margin Compression | operating margin down ≥ 3pt year on year | Watch |

Thresholds live in `lib/flags/thresholds.ts`. Debt-to-equity uses total liabilities ÷ equity, because interest-bearing debt is tagged too differently across companies to compare reliably.

## Getting clean numbers out of XBRL

Most of the work was in `lib/sec/normalize.ts`. The SEC Company Facts API is detailed, but a few things are easy to get wrong:

- **The same line item uses different tags.** Revenue moved from `SalesRevenueNet` to `RevenueFromContractWithCustomerExcludingAssessedTax` after ASC 606, and some companies use `Revenues`. Each metric has a priority list of tags (`concepts.ts`), and the tag actually used is shown in the Evidence screen.
- **`fy` is the filing's year, not the period's.** A FY2024 10-K also contains FY2023 and FY2022 numbers, all marked `fy=2024`. Years are labelled from the filing in which that period is the latest one.
- **Fiscal years don't follow the calendar.** Apple ends in September, Microsoft in June and NVIDIA in January, so the `frame` field is ignored and periods are matched by end date. 52/53-week years are accepted (350–380 days).
- **Quarterly values and restatements.** Only 10-K and 10-K/A facts covering a full year are used. When a period was restated, the latest filing wins.

## Run locally

```bash
cp .env.example .env.local   # SEC asks for a User-Agent with your contact email
npm install
npm run dev                  # http://localhost:3000
npm test                     # Vitest
```

## Deploy (Vercel)

Import the repository in Vercel and add one environment variable, `SEC_USER_AGENT` (for example `FinSight AI you@example.com`). No other services or API keys are needed. SEC responses are cached for a day, which keeps requests well under SEC's limit of 10 per second.

## Tech

Next.js (App Router, Cache Components), TypeScript, Tailwind CSS, Recharts, Vitest. Data comes only from SEC EDGAR, with no paid APIs.

## Limitations and next steps

- Annual 10-K data only, with no quarterly view
- Five rules is a starting point. Inventory build-up and changes in days sales outstanding would be natural next ones.
- The tests use small synthetic datasets in the shape of the SEC API, not saved real filings
- Benchmarking two companies side by side is designed in Figma but not built yet
- An LLM-written report could sit behind `ReportGenerator`, limited to the numbers the app has already calculated
