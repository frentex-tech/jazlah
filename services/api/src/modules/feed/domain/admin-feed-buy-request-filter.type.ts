/**
 * The filters of the admin buy requests list (moderation.md §5.3). `statuses` are as of
 * now. `q` matches the notes or the owner's name. `ids` keeps only those requests.
 * `from`/`to` are Riyadh days (`yyyy-MM-dd`) on `createdAt`.
 */
export type AdminFeedBuyRequestFilter = Readonly<{
  statuses?: readonly ('open' | 'closed' | 'expired' | 'removed')[];
  /** The owner is (true) or isn't (false) feed-banned now. */
  ownerBanned?: boolean;
  typeId?: string;
  city?: string;
  q?: string;
  from?: string;
  to?: string;
  ids?: readonly string[];
}>;
