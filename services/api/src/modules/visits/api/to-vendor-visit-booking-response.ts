import type { VisitBookingView } from '../application/visit-booking-view.type';
import { visitBookingVendorActions } from '../domain/visit-booking-vendor-actions';
import type { VendorVisitBookingResponseDto } from './dto/vendor-visit-booking-response.dto';
import { toVisitBookingFieldsResponse } from './to-visit-booking-fields-response';

/** A booking as its vendor sees it (visits.md §3.4 vendor view). */
export function toVendorVisitBookingResponse({
  booking,
  customer,
  moment,
}: VisitBookingView): VendorVisitBookingResponseDto {
  return {
    ...toVisitBookingFieldsResponse(booking),
    customer: customer ?? { id: booking.userId, name: null, phone: null },
    feePaid: booking.feePaidAt !== null,
    allowedActions: visitBookingVendorActions(booking, moment),
  };
}
