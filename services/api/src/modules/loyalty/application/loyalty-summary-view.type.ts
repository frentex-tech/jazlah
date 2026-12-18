import type { LoyaltySummary } from '../domain/loyalty-summary.type';

/** The programme's totals and what the outstanding points are worth now. */
export type LoyaltySummaryView = LoyaltySummary &
  Readonly<{ outstandingValueHalalas: number }>;
