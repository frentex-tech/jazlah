import type { VisitSeats } from '../ports/visit-seats.port';
import type { VisitActiveBookings } from '../visit-active-bookings.type';
import type { VisitSlotLoad } from '../visit-slot-load.type';

/** VisitSeats in memory, for unit tests: rows per vendor. */
export class InMemoryVisitSeats implements VisitSeats {
  loadRows: (VisitSlotLoad & { vendorId: string })[] = [];
  bookingRows: (VisitActiveBookings & { vendorId: string })[] = [];

  loads(vendorId: string, from: string, to: string): Promise<VisitSlotLoad[]> {
    return Promise.resolve(
      this.loadRows.filter((row) => inRange(row, vendorId, from, to)),
    );
  }

  activeBookings(
    vendorId: string,
    from: string,
    to: string,
  ): Promise<VisitActiveBookings[]> {
    return Promise.resolve(
      this.bookingRows.filter((row) => inRange(row, vendorId, from, to)),
    );
  }
}

function inRange(
  row: { vendorId: string; date: string },
  vendorId: string,
  from: string,
  to: string,
): boolean {
  return row.vendorId === vendorId && row.date >= from && row.date <= to;
}
