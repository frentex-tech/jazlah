/** Buy requests per status as of now, whatever the filters (moderation.md §5.3). */
export type AdminFeedBuyRequestCounts = Readonly<{
  open: number;
  closed: number;
  expired: number;
  removed: number;
}>;
