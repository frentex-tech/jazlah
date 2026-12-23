import type { NewOccasionRequestLine } from '../domain/new-occasion-request-line.type';
import type { OccasionEstimate } from '../domain/occasion-estimate.type';

/** A priced, unsaved request (`/estimate`): its lines and the estimate with the review verdict. */
export type OccasionEstimateView = Readonly<{
  lines: readonly NewOccasionRequestLine[];
  estimate: OccasionEstimate;
}>;
