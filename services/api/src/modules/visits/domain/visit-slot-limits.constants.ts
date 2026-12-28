/** The slot list rules of every write (visits.md §3.6) and the horizon's top (§8). */
export const VISIT_SLOT_LIMITS = {
  maxSlots: 8,
  stepMinutes: 15,
  minCapacity: 1,
  maxCapacity: 500,
  /** `visits.bookingHorizonDays` is at most this, so no date override lies further out. */
  maxHorizonDays: 90,
} as const;
