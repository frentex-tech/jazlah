import type { VisitBookingDetailView } from '../application/visit-booking-detail-view.type';
import type { VisitBookingView } from '../application/visit-booking-view.type';
import { visitBookingVendorActions } from '../domain/visit-booking-vendor-actions';
import type { VendorVisitBookingResponseDto } from './dto/vendor-visit-booking-response.dto';
import { toVisitBookingAnimalsField } from './to-visit-booking-animals-field';
import { toVisitBookingFieldsResponse } from './to-visit-booking-fields-response';

/** A booking as its vendor sees it (visits.md §3.4 vendor view); a detail view adds `animals` (animals.md §4.5). */
export function toVendorVisitBookingResponse(
  view: VisitBookingView | VisitBookingDetailView,
): VendorVisitBookingResponseDto {
  const { booking, customer, moment } = view;
  return {
    ...toVisitBookingFieldsResponse(booking, moment.now, view.creditTaken),
    customer: customer ?? { id: booking.userId, name: null, phone: null },
    feePaid: booking.feePaidAt !== null,
    allowedActions: visitBookingVendorActions(booking, moment),
    ...toVisitBookingAnimalsField(view),
  };
}
