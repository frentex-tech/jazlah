import type { VisitActiveBookings } from '../visit-active-bookings.type';
import type { VisitSlotLoad } from '../visit-slot-load.type';

/** Reads the seats taken and the active bookings of a vendor's days (§3.1, §3.6, §5.3). */
export interface VisitSeats {
  /** The seat counters from `from` to `to` (Riyadh days), inclusive. */
  loads(vendorId: string, from: string, to: string): Promise<VisitSlotLoad[]>;
  /** The active bookings (D9) per (date, start) from `from` to `to`, inclusive. */
  activeBookings(
    vendorId: string,
    from: string,
    to: string,
  ): Promise<VisitActiveBookings[]>;
}

export const VISIT_SEATS = Symbol('VISIT_SEATS');
