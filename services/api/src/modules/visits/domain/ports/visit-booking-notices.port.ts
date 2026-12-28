import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { VisitBooking } from '../visit-booking.type';

export const VISIT_BOOKING_NOTICES = Symbol('VISIT_BOOKING_NOTICES');

/**
 * The customer's visit notifications (visits.md §7.1), written to the notifications outbox
 * in the caller's transaction, each keyed once per booking; nothing while `visits` is off.
 */
export interface VisitBookingNotices {
  booked(booking: VisitBooking, vendorName: LocalizedText): Promise<void>;
  cancelledByVendor(
    booking: VisitBooking,
    vendorName: LocalizedText,
  ): Promise<void>;
  reminder24h(booking: VisitBooking, vendorName: LocalizedText): Promise<void>;
  reminder2h(booking: VisitBooking, vendorName: LocalizedText): Promise<void>;
}
