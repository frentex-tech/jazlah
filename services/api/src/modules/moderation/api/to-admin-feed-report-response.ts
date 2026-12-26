import type { AdminFeedReport } from '../domain/admin-feed-report.type';
import type { AdminFeedReportResponseDto } from './dto/admin-feed-report-response.dto';

/** A report in the admin queue (contract §5.4). */
export function toAdminFeedReportResponse(
  report: AdminFeedReport,
): AdminFeedReportResponseDto {
  return {
    id: report.id,
    number: report.number,
    status: report.status,
    targetType: report.targetType,
    reason: report.reason,
    reporter: { id: report.reporter.id, name: report.reporter.name },
    reportedUser: {
      id: report.reportedUser.id,
      name: report.reportedUser.name,
      feedBanned: report.reportedUser.feedBanned,
    },
    context: {
      type: report.context.type,
      id: report.context.id,
      title: report.contextTitle,
    },
    createdAt: report.createdAt.toISOString(),
  };
}
