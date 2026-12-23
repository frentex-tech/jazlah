import type { OccasionDayUnavailableReason } from './occasion-day-unavailable-reason.type';

/** Why an event day can't take a request: a `DAY_NOT_AVAILABLE` reason, or FULL (`DAY_FULL`). */
export type OccasionDayProblem = OccasionDayUnavailableReason | 'FULL';
