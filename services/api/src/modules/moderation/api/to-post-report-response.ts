import type { FeedReport } from '../domain/feed-report.type';
import type { PostReportResponseDto } from './dto/post-report-response.dto';

/** A report in a post's admin detail (contract §5.3 `reports`). */
export function toPostReportResponse(
  report: FeedReport,
): PostReportResponseDto {
  return {
    id: report.id,
    number: report.number,
    targetType: report.targetType,
    reason: report.reason,
    status: report.status,
    createdAt: report.createdAt.toISOString(),
  };
}
