import type { AdminFeedPostView } from '../application/admin-feed-post-view.type';
import type { AdminFeedListing } from '../domain/admin-feed-listing.type';
import type { AdminFeedListingDetailResponseDto } from './dto/admin-feed-listing-detail-response.dto';
import { toAdminFeedListingResponse } from './to-admin-feed-listing-response';
import { toPostReportResponse } from './to-post-report-response';

/** A listing's admin detail (contract §5.3), also what remove and restore answer. */
export function toAdminFeedListingDetailResponse(
  view: AdminFeedPostView<AdminFeedListing>,
): AdminFeedListingDetailResponseDto {
  const { createdAt, updatedAt, seller, ...item } =
    toAdminFeedListingResponse(view);
  const { post } = view;
  return {
    ...item,
    seller: { ...seller, phone: post.seller.phone },
    removedBy: post.removedBy === null ? null : { ...post.removedBy },
    reports: view.reports.map(toPostReportResponse),
    allowedActions: [...view.allowedActions],
    createdAt,
    updatedAt,
  };
}
