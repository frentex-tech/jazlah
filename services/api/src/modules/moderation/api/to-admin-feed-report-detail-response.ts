import type { FeedReportView } from '../application/feed-report-view.type';
import type { AdminFeedReportDetailResponseDto } from './dto/admin-feed-report-detail-response.dto';
import { toAdminFeedReportResponse } from './to-admin-feed-report-response';
import { toReportActionEntryResponse } from './to-report-action-entry-response';

/** A report's admin detail (contract §5.4), also what every report action answers. */
export function toAdminFeedReportDetailResponse(
  view: FeedReportView,
): AdminFeedReportDetailResponseDto {
  const { report } = view;
  const {
    id,
    number,
    status,
    targetType,
    reason,
    reporter,
    reportedUser,
    context,
  } = toAdminFeedReportResponse(report);
  return {
    id,
    number,
    status,
    targetType,
    targetId: report.targetId,
    reason,
    note: report.note,
    reporter,
    reportedUser,
    context: { ...context, status: view.contextStatus },
    previousReports: view.previousReports,
    actions: view.actions.map(toReportActionEntryResponse),
    allowedActions: [...view.allowedActions],
    createdAt: report.createdAt.toISOString(),
    closedAt: report.closedAt?.toISOString() ?? null,
  };
}
