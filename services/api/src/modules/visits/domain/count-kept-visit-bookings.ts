import type { VisitActiveBookings } from './visit-active-bookings.type';
import type { VisitSlot } from './visit-slot.type';

/** The active bookings on `date` whose start is not among `slots` any more (D4, `keptBookings`). */
export function countKeptVisitBookings(
  date: string,
  slots: readonly VisitSlot[],
  bookings: readonly VisitActiveBookings[],
): number {
  const starts = new Set(slots.map((slot) => slot.startMinute));
  return bookings
    .filter((row) => row.date === date && !starts.has(row.startMinute))
    .reduce((sum, row) => sum + row.active, 0);
}
