import type { VisitBookingDetailView } from '../application/visit-booking-detail-view.type';
import type { VisitBookingView } from '../application/visit-booking-view.type';
import type { AdminVisitBookingResponseDto } from './dto/admin-visit-booking-response.dto';
import { toVendorVisitBookingResponse } from './to-vendor-visit-booking-response';
import { toVisitBookingPaymentResponse } from './to-visit-booking-payment-response';
import { toVisitBookingVendorResponse } from './to-visit-booking-vendor-response';

/** A booking as admins see it (visits.md §3.4): the vendor view (with `animals` on a detail) plus `vendor` and `payment`, no actions. */
export function toAdminVisitBookingResponse(
  view: VisitBookingView | VisitBookingDetailView,
): AdminVisitBookingResponseDto {
  return {
    ...toVendorVisitBookingResponse(view),
    vendor: toVisitBookingVendorResponse(view.booking.vendorId, view.vendor),
    payment: toVisitBookingPaymentResponse(view.payment),
    allowedActions: [],
  };
}
