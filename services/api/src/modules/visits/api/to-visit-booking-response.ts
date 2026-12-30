import type { VisitBookingDetailView } from '../application/visit-booking-detail-view.type';
import type { VisitBookingView } from '../application/visit-booking-view.type';
import { ACTIVE_VISIT_BOOKING_STATUSES } from '../domain/visit-booking-statuses.constants';
import { visitBookingCustomerActions } from '../domain/visit-booking-customer-actions';
import { VISIT_BOOKING_RULES } from '../domain/visit-booking-rules.constants';
import type { VisitBookingResponseDto } from './dto/visit-booking-response.dto';
import { toVisitBookingFieldsResponse } from './to-visit-booking-fields-response';
import { toVisitBookingPaymentResponse } from './to-visit-booking-payment-response';
import { toVisitBookingAnimalsField } from './to-visit-booking-animals-field';
import { toVisitBookingVendorResponse } from './to-visit-booking-vendor-response';
import { visitDirectionsUrl } from './visit-directions-url';

/**
 * A booking as its customer sees it (visits.md §3.4); the farm's phone only while the
 * booking is active (§3.2). A detail view adds `animals` (animals.md §4.5); list rows don't.
 */
export function toVisitBookingResponse(
  view: VisitBookingView | VisitBookingDetailView,
): VisitBookingResponseDto {
  const { booking, vendor, payment, moment } = view;
  const active = (ACTIVE_VISIT_BOOKING_STATUSES as readonly string[]).includes(
    booking.status,
  );
  return {
    ...toVisitBookingFieldsResponse(booking, moment.now, view.creditTaken),
    vendor: toVisitBookingVendorResponse(booking.vendorId, vendor),
    farm:
      vendor?.farm == null
        ? null
        : {
            latitude: vendor.farm.latitude,
            longitude: vendor.farm.longitude,
            address: vendor.farm.address,
            instructions:
              vendor.farm.instructions === null
                ? null
                : { ...vendor.farm.instructions },
            phone: active ? vendor.contactPhone : null,
            directionsUrl: visitDirectionsUrl(
              vendor.farm.latitude,
              vendor.farm.longitude,
            ),
          },
    payment: toVisitBookingPaymentResponse(payment),
    paymentExpiresAt: booking.paymentExpiresAt,
    freeCancelUntil: new Date(
      booking.startsAt.getTime() - VISIT_BOOKING_RULES.freeCancelMs,
    ),
    allowedActions: visitBookingCustomerActions(booking, moment.now),
    ...toVisitBookingAnimalsField(view),
  };
}
