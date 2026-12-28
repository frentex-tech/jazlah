import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { VisitBookingNotices } from '../ports/visit-booking-notices.port';
import type { VisitBooking } from '../visit-booking.type';

/** VisitBookingNotices that records each notice, for unit tests. */
export class RecordedVisitBookingNotices implements VisitBookingNotices {
  sent: { kind: string; bookingId: string; vendorName: string }[] = [];

  booked(booking: VisitBooking, vendorName: LocalizedText): Promise<void> {
    return this.record('booked', booking, vendorName);
  }

  cancelledByVendor(
    booking: VisitBooking,
    vendorName: LocalizedText,
  ): Promise<void> {
    return this.record('cancelledByVendor', booking, vendorName);
  }

  reminder24h(booking: VisitBooking, vendorName: LocalizedText): Promise<void> {
    return this.record('reminder24h', booking, vendorName);
  }

  reminder2h(booking: VisitBooking, vendorName: LocalizedText): Promise<void> {
    return this.record('reminder2h', booking, vendorName);
  }

  private record(
    kind: string,
    booking: VisitBooking,
    vendorName: LocalizedText,
  ): Promise<void> {
    this.sent = [
      ...this.sent,
      { kind, bookingId: booking.id, vendorName: vendorName.en },
    ];
    return Promise.resolve();
  }
}
