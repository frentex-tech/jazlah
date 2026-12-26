/**
 * The filters of `GET /v1/admin/feed/listings` (contract §5.3); `deleted` is never listed.
 * `ids`, when given, keeps only those listings: moderation passes the listings with an
 * open report for `reported=true`. `from`/`to` are Riyadh days (`yyyy-MM-dd`) on `createdAt`.
 */
export type AdminFeedListingFilter = Readonly<{
  statuses?: readonly ('active' | 'paused' | 'expired' | 'removed')[];
  removedOrBanned?: boolean;
  typeId?: string;
  city?: string;
  q?: string;
  from?: string;
  to?: string;
  sellerBanned?: boolean;
  ids?: readonly string[];
}>;
