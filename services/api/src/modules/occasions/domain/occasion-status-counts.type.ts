import type { OccasionRequestStatus } from './occasion-request-status.type';

/** How many requests are in each status, whatever the filters. */
export type OccasionStatusCounts = Readonly<
  Record<OccasionRequestStatus, number>
>;
