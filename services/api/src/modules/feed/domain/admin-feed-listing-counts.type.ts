/** Listings per tab and status as of now, whatever the filters (moderation.md §5.3); `published` = active + paused + expired. */
export type AdminFeedListingCounts = Readonly<{
  published: number;
  // #150: feedBanned count `removedOrBanned` (removed, or a banned seller's).
  active: number;
  paused: number;
  expired: number;
  removed: number;
}>;
