/**
 * The filters of the admin listings list (moderation.md §5.3); `deleted` is never listed.
 * `statuses` are as of now. `q` matches the title or the seller's business name. `ids`
 * keeps only those listings. `from`/`to` are Riyadh days (`yyyy-MM-dd`) on `createdAt`.
 */
export type AdminFeedListingFilter = Readonly<{
  statuses?: readonly ('active' | 'paused' | 'expired' | 'removed')[];
  /** `removed`, or a feed-banned seller's (moderation.md §5.3 `group=removed_or_banned`). */
  removedOrBanned?: boolean;
  /** The seller is (true) or isn't (false) feed-banned now. */
  sellerBanned?: boolean;
  typeId?: string;
  city?: string;
  q?: string;
  from?: string;
  to?: string;
  ids?: readonly string[];
}>;
