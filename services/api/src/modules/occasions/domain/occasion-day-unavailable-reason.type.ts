import type { OCCASION_DAY_UNAVAILABLE_REASONS } from './occasion-day-unavailable-reasons.constants';

export type OccasionDayUnavailableReason =
  (typeof OCCASION_DAY_UNAVAILABLE_REASONS)[number];
