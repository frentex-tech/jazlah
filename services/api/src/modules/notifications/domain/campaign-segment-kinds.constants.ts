/** Who a campaign goes to; always only reachable customers who accept marketing, never App Review accounts. */
export const CAMPAIGN_SEGMENT_KINDS = [
  'all',
  'ordered_within_days',
  'never_ordered',
  'loyalty_tier',
  'city',
] as const;
