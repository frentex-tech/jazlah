import type { AdminFeedListingFilter } from '../domain/admin-feed-listing-filter.type';

/** The query of `GET /v1/admin/feed/listings` (contract §5.3); `reported` becomes feed's `ids`. */
export type AdminFeedListingListQuery = Omit<AdminFeedListingFilter, 'ids'> &
  Readonly<{ reported?: boolean }>;
