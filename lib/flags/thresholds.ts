/** All red-flag thresholds in one place. Shown in the Evidence panel so users can see exactly what triggered. */
export const THRESHOLDS = {
  /** Receivables growth minus revenue growth, in fraction points (0.10 = 10pt). */
  receivablesGap: 0.1,
  /** Debt-to-Equity rise vs prior year: absolute (×) or relative (fraction). Either triggers. */
  leverageRiseAbs: 0.5,
  leverageRiseRel: 0.25,
  /** Operating margin decline vs prior year, in fraction points (0.03 = 3pt). */
  marginDrop: 0.03,
} as const;
