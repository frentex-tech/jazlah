/** A seller's listings per «إعلاناتي» tab (feed.md §4.3), with expiry read as of now (D-7). */
export interface FeedListingCounts {
  active: number;
  paused: number;
  expired: number;
  removed: number;
}
