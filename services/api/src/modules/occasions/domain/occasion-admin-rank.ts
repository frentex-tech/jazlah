import type { OccasionRequestStatus } from './occasion-request-status.type';

/** The admin queue's group of a status: `needs_quote` (0) before every other (1); the cursor carries it. */
export function occasionAdminRank(status: OccasionRequestStatus): number {
  return status === 'needs_quote' ? 0 : 1;
}
