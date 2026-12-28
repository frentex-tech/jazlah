/** The booking machine (visits.md §2). */
export const VISIT_BOOKING_STATUSES = [
  'pending_payment',
  'booked',
  'checked_in',
  'completed',
  'cancelled',
  'no_show',
  'expired',
] as const;

/** Active bookings (D9): they hold seats and block a second booking of the same slot. */
export const ACTIVE_VISIT_BOOKING_STATUSES = [
  'pending_payment',
  'booked',
  'checked_in',
] as const;

/** Statuses whose seats stay taken (§3.1): every status but `cancelled` and `expired`. */
export const SEAT_TAKING_VISIT_BOOKING_STATUSES = [
  'pending_payment',
  'booked',
  'checked_in',
  'completed',
  'no_show',
] as const;
