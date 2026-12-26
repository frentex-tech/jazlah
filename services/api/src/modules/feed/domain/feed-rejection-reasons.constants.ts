/** Why an admin rejects a seller application (moderation.md §3.5, the `feed_rejection_reason` enum). */
export const FEED_REJECTION_REASONS = [
  'incomplete_info',
  'invalid_registration',
  'not_feed_business',
  'other',
] as const;
