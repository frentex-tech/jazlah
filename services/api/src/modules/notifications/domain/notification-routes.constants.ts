/** Where a notification opens in the app: the authenticated order detail, one Sahm Al-Khair batch, a marketing campaign (its optional deep link), the customer’s occasion request, the seller’s own feed listing, or the customer’s own feed buy request. */
export const NOTIFICATION_ROUTES = [
  'order',
  'charity',
  'campaign',
  'occasion',
  'feed_listing',
  'feed_buy_request',
] as const;
