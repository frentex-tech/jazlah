/** Listings per tab and status, whatever the filters (contract §5.3); moderation adds `reported`. */
export type AdminFeedListingCounts = Readonly<{
  published: number;
  removedOrBanned: number;
  active: number;
  paused: number;
  expired: number;
  removed: number;
}>;
