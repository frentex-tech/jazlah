/** Buy requests per status, whatever the filters (contract §5.3); moderation adds `reported`. */
export type AdminFeedBuyRequestCounts = Readonly<{
  open: number;
  closed: number;
  expired: number;
  removed: number;
}>;
