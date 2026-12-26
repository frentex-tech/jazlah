import type { AdminFeedReport } from '../domain/admin-feed-report.type';
import type { ModerationStep } from '../domain/moderation-step.type';
import type { ReportAction } from '../domain/report-action.type';

/** A report's admin detail (contract §5.4): the post's status now (null when it is gone), «بلاغات سابقة», its steps oldest first and what may be done now. */
export type FeedReportView = Readonly<{
  report: AdminFeedReport;
  contextStatus: string | null;
  previousReports: number;
  actions: readonly ModerationStep[];
  allowedActions: readonly ReportAction[];
}>;
