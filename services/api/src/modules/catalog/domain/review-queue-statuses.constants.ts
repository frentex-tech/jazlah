/** The review queue's tabs: waiting items, or those an admin approved or rejected. */
export const REVIEW_QUEUE_STATUSES = [
  'pending',
  'approved',
  'rejected',
] as const;

export type ReviewQueueStatus = (typeof REVIEW_QUEUE_STATUSES)[number];
