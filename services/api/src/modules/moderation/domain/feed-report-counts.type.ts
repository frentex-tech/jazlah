import type { ReportTargetType } from './report-target-type.type';

/** Reports per target type and tab, whatever the filters (contract §5.4). */
export type FeedReportCounts = Readonly<
  Record<
    ReportTargetType,
    Readonly<{ open: number; in_review: number; closed: number }>
  >
>;
