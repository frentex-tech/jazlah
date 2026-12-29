import type { VisitBookingCustomerBrief } from '../visit-booking-customer-brief.type';
import type { VisitBookingVendorBrief } from '../visit-booking-vendor-brief.type';

export const VISIT_BOOKING_PARTIES = Symbol('VISIT_BOOKING_PARTIES');

/** Who a booking is between, as shown now: its vendor and its customer, read for many at once. */
export interface VisitBookingParties {
  vendorsOf(
    vendorIds: readonly string[],
  ): Promise<ReadonlyMap<string, VisitBookingVendorBrief>>;
  customersOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, VisitBookingCustomerBrief>>;
}
