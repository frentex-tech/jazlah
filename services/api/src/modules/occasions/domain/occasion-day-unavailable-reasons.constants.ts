/**
 * Why `POST` refuses an event day: `DAY_NOT_AVAILABLE` with `details.reason` one of these.
 * PAST_CUTOFF is before `earliestDate`; OUTSIDE_HORIZON after the booking horizon. A day
 * without room for the carcasses is `DAY_FULL` instead.
 */
export const OCCASION_DAY_UNAVAILABLE_REASONS = [
  'PAST_CUTOFF',
  'CLOSED',
  'OUTSIDE_HORIZON',
] as const;
