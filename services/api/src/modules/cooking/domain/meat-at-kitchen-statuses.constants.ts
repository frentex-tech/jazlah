import type { CookingJobStatus } from './cooking-job-status.type';

/** The meat is at (or on its way to) the kitchen: a reschedule keeps the job there, over capacity if need be (§3). */
export const MEAT_AT_KITCHEN_STATUSES: readonly CookingJobStatus[] = [
  'meat_sent',
  'received',
  'cooking',
];
