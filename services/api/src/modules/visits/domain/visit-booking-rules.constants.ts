const HOUR_MS = 60 * 60 * 1_000;

/** The visit rules that are code, not settings (visits.md §8). */
export const VISIT_BOOKING_RULES = {
  /** Free cancel while `now ≤ startsAt − 24 h` (§2). */
  freeCancelMs: 24 * HOUR_MS,
  /** The reminders' leads before `startsAt` (§7.2). */
  reminder24hMs: 24 * HOUR_MS,
  reminder2hMs: 2 * HOUR_MS,
  /** The fee credit ends this long after `completedAt` (§3.4). */
  feeCreditMs: 7 * 24 * HOUR_MS,
} as const;
