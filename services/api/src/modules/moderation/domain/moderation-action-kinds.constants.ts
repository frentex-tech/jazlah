/** One row of `feed_moderation_actions` (contract §8, enum `feed_moderation_action`). */
export const MODERATION_ACTION_KINDS = [
  'seller_approved',
  'seller_rejected',
  'post_removed',
  'post_restored',
  'report_warned',
  'report_closed',
  'report_dismissed',
  'user_banned',
  'user_unbanned',
  'closed_by_cascade',
] as const;
