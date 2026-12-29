import type { VisitBookingSummary } from '../visit-booking-summary.type';
import type { VisitBookingReader } from '../ports/visit-booking-reader.port';

/** VisitBookingReader over fixed bookings (unit tests only). */
export class FixedVisitBookingReader implements VisitBookingReader {
  readonly bookings: VisitBookingSummary[] = [];

  findForVendor(
    bookingId: string,
    vendorId: string,
  ): Promise<VisitBookingSummary | null> {
    return Promise.resolve(
      this.bookings.find(
        (b) => b.id === bookingId && b.vendorId === vendorId,
      ) ?? null,
    );
  }

  lockForVendor(
    bookingId: string,
    vendorId: string,
  ): Promise<VisitBookingSummary | null> {
    return this.findForVendor(bookingId, vendorId);
  }
}
