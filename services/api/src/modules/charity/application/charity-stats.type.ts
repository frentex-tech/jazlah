import type { CharityReport } from '../domain/charity-report.type';

/** This month's Sahm Al-Khair figures, as the customer app shows them. */
export type CharityStats = Readonly<{
  /** `yyyy-MM`, Riyadh calendar. */
  month: string;
  report: CharityReport;
}>;
