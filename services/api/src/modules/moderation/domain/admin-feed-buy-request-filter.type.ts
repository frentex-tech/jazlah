/**
 * The filters of `GET /v1/admin/feed/buy-requests` (contract §5.3). `ids`, when given,
 * keeps only those requests: moderation passes the requests with an open report for
 * `reported=true`. `from`/`to` are Riyadh days (`yyyy-MM-dd`) on `createdAt`.
 */
export type AdminFeedBuyRequestFilter = Readonly<{
  statuses?: readonly ('open' | 'closed' | 'expired' | 'removed')[];
  typeId?: string;
  city?: string;
  q?: string;
  from?: string;
  to?: string;
  ownerBanned?: boolean;
  ids?: readonly string[];
}>;
