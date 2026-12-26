import type { AdminFeedBuyRequestFilter } from '../domain/admin-feed-buy-request-filter.type';

/** The query of `GET /v1/admin/feed/buy-requests` (contract §5.3); `reported` becomes feed's `ids`. */
export type AdminFeedBuyRequestListQuery = Omit<
  AdminFeedBuyRequestFilter,
  'ids'
> &
  Readonly<{ reported?: boolean }>;
