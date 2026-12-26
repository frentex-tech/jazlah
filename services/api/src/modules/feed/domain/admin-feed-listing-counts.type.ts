/** Listings per tab and status as of now, whatever the filters (moderation.md §5.3); `published` = active + paused + expired. */
export type AdminFeedListingCounts = Readonly<{
  published: number;
  /** Removed, or a feed-banned seller's (the third tab). */
  removedOrBanned: number;
  active: number;
  paused: number;
  expired: number;
  removed: number;
}>;
