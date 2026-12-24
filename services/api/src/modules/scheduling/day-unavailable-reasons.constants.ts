/**
 * Why a day cannot be chosen: past the cut-off, a closed day, full, beyond the booking
 * horizon, or the store closed that day (pickup). Adha carts only (#131): a line's cut
 * not allowed, a cooked line on a day without cooking, and (in DAY_NOT_AVAILABLE
 * details only) a date that is not a season day.
 */
export const DAY_UNAVAILABLE_REASONS = [
  'PAST_CUTOFF',
  'CLOSED',
  'FULL',
  'OUTSIDE_HORIZON',
  'VENDOR_CLOSED',
  'CUT_NOT_ALLOWED',
  'COOKING_NOT_ALLOWED',
  'NOT_SEASON_DAY',
] as const;
