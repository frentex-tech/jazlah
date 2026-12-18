/** Who a campaign goes to; always only customers who accept marketing, never App Review accounts. */
export const CAMPAIGN_SEGMENT_KINDS = [
  'all',
  'city',
  'has_ordered',
  'never_ordered',
  'last_order_before',
] as const;
