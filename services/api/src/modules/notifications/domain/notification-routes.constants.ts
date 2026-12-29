/** Where a notification opens in the app: the authenticated order detail, one Sahm Al-Khair batch, a marketing campaign (its optional deep link), the customer’s occasion request, a feed listing or buy request, the feed seller application, the feed home (moderation.md §9), the customer’s visit booking (visits.md §7.1), or a reserved animal (animals.md §7). */
export const NOTIFICATION_ROUTES = [
  'order',
  'charity',
  'campaign',
  'occasion',
  'feed_listing',
  'feed_buy_request',
  'feed_seller',
  'feed',
  'animal',
  'visit',
] as const;
