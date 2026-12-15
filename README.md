# FinSight AI — Red Flag Intelligence

Beyond financial ratios: rule-based detection of financial red flags from SEC EDGAR data, with every
number traced back to its XBRL tag and filing. Signals are prompts for further review, never conclusions
of fraud or distress.

## Run locally

```bash
cp .env.example .env.local   # set SEC_USER_AGENT to "FinSight AI your-email@example.com"
npm install
npm run dev                  # http://localhost:3000
npm test                     # unit tests (Vitest)
```

## Status

- [x] Stage 1 — SEC ticker → CIK lookup, Company Facts fetch (server-side, cached 1 day), XBRL normalisation
- [x] Stage 2 — Ratio engine (`lib/metrics/ratios.ts`): 8 ratios, each with formula, inputs and a reason when not computable
- [x] Stage 3 — Red flag rules + evidence (`lib/flags/`): 5 rules, thresholds in one file, each result carries its numbers, formulas and source filings
- [x] Stage 4 — Dashboard UI: Overview, Red Flag Center, Evidence Explorer, Landing (Benchmarking not built yet)
- [x] Stage 5 — Research report (`lib/report/`): six-section template report behind a `ReportGenerator` interface for a later LLM writer
- [ ] Stage 6 — Polish + Vercel deploy

## How XBRL data is normalised (`lib/sec/`)

- Each metric has a priority list of us-gaap tags (`concepts.ts`); the first tag with a value wins per year,
  so tag switches (e.g. `SalesRevenueNet` → ASC 606 revenue tag) line up.
- Only 10-K / 10-K/A facts; durations of 350–380 days (52/53-week years), balance sheet by period end.
- A fact's `fy` is the filing's fiscal year, not the period's, so years are labelled from the filing in which
  the period is the latest one. Restated values: the latest filing wins.
- Missing values stay `null` ("Not reported"); nothing is estimated. Total liabilities, when not reported,
  is derived as `LiabilitiesAndStockholdersEquity − equity` and marked calculated.
