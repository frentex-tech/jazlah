/** Where a notification opens in the app: the authenticated order detail, one Sahm Al-Khair batch, a marketing campaign (its optional deep link), or the customer’s occasion request. */
export const NOTIFICATION_ROUTES = [
  'order',
  'charity',
  'campaign',
  'occasion',
] as const;
