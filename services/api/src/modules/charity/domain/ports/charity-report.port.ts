import type { CharityReport } from '../charity-report.type';

export const CHARITY_REPORTS = Symbol('CHARITY_REPORTS');

/** The admin report's figures. */
export interface CharityReports {
  /** Contributions paid and sacrifices executed in [from, to), with the open and full counts now. */
  report(from: Date, to: Date): Promise<CharityReport>;
}
