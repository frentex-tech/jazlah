import type { FeedReport } from '../domain/feed-report.type';
import type { CustomerReportResponseDto } from './dto/customer-report-response.dto';

/** The reporter's view of a report (contract §5.1). */
export function toCustomerReportResponse(
  report: FeedReport,
): CustomerReportResponseDto {
  return {
    id: report.id,
    number: report.number,
    targetType: report.targetType,
    targetId: report.targetId,
    reason: report.reason,
    status: report.status,
    createdAt: report.createdAt.toISOString(),
  };
}
