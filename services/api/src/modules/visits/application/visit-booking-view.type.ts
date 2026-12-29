import type { VisitBookingCustomerBrief } from '../domain/visit-booking-customer-brief.type';
import type { VisitBookingMoment } from '../domain/visit-booking-moment.type';
import type { VisitBookingVendorBrief } from '../domain/visit-booking-vendor-brief.type';
import type { VisitBooking } from '../domain/visit-booking.type';
import type { VisitPaymentView } from './visit-payment-view.type';

/** A booking with what every audience's answer is built from (visits.md §3.4), read at `moment`. */
export type VisitBookingView = Readonly<{
  booking: VisitBooking;
  /** Null only if the vendor row is gone (it never is: bookings restrict its deletion). */
  vendor: VisitBookingVendorBrief | null;
  customer: VisitBookingCustomerBrief | null;
  /** The latest online attempt; null for a free or wallet booking. */
  payment: VisitPaymentView | null;
  /** An animal took the booking's fee credit (cancelled since or not): `feeCreditHalalas` is 0 (#1068). */
  creditTaken: boolean;
  moment: VisitBookingMoment;
}>;
