const DAY_MS = 24 * 60 * 60 * 1000;

/** `at` plus whole days of 24 hours: a listing's life is counted in instants, not Riyadh days (feed.md §2.2). */
export function addFeedListingDays(at: Date, days: number): Date {
  return new Date(at.getTime() + days * DAY_MS);
}
