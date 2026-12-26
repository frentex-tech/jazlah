import type { AdminFeedPostView } from '../application/admin-feed-post-view.type';
import type { AdminFeedBuyRequest } from '../domain/admin-feed-buy-request.type';
import type { AdminFeedBuyRequestDetailResponseDto } from './dto/admin-feed-buy-request-detail-response.dto';
import { toAdminFeedBuyRequestResponse } from './to-admin-feed-buy-request-response';
import { toPostReportResponse } from './to-post-report-response';

/** A buy request's admin detail (contract §5.3), also what remove and restore answer. */
export function toAdminFeedBuyRequestDetailResponse(
  view: AdminFeedPostView<AdminFeedBuyRequest>,
): AdminFeedBuyRequestDetailResponseDto {
  const { createdAt, ...item } = toAdminFeedBuyRequestResponse(view);
  const { removedBy } = view.post;
  return {
    ...item,
    removedBy: removedBy === null ? null : { ...removedBy },
    reports: view.reports.map(toPostReportResponse),
    allowedActions: [...view.allowedActions],
    createdAt,
  };
}
