/** What a moderation step acts on (`feed_moderation_actions.subject_type`, contract §8). */
export type ModerationSubjectType =
  | 'feed_seller_application'
  | 'feed_listing'
  | 'feed_buy_request'
  | 'user'
  | 'feed_report';
