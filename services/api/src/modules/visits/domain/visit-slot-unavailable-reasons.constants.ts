/** Why a slot can't be booked (visits.md §5.2, `VISIT_SLOT_NOT_AVAILABLE` `details.reason`). */
export const VISIT_SLOT_UNAVAILABLE_REASONS = [
  'not_offered',
  'closed',
  'no_slot',
  'too_soon',
  'out_of_range',
] as const;
