/** Why an admin removes a listing or buy request (moderation.md §3.5, the `feed_removal_reason` enum). */
export const FEED_REMOVAL_REASONS = [
  'prohibited_item',
  'misleading',
  'offensive_content',
  'fraud',
  'duplicate',
  'other',
] as const;
