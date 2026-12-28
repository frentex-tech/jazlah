import type { VisitBookingView } from '../application/visit-booking-view.type';
import { ACTIVE_VISIT_BOOKING_STATUSES } from '../domain/visit-booking-statuses.constants';
import { visitBookingCustomerActions } from '../domain/visit-booking-customer-actions';
import { VISIT_BOOKING_RULES } from '../domain/visit-booking-rules.constants';
import type { VisitBookingResponseDto } from './dto/visit-booking-response.dto';
import { toVisitBookingFieldsResponse } from './to-visit-booking-fields-response';
import { toVisitBookingPaymentResponse } from './to-visit-booking-payment-response';
import { toVisitBookingVendorResponse } from './to-visit-booking-vendor-response';
import { visitDirectionsUrl } from './visit-directions-url';

/** A booking as its customer sees it (visits.md §3.4); the farm's phone only while the booking is active (§3.2). */
export function toVisitBookingResponse({
  booking,
  vendor,
  payment,
  moment,
}: VisitBookingView): VisitBookingResponseDto {
  const active = (ACTIVE_VISIT_BOOKING_STATUSES as readonly string[]).includes(
    booking.status,
  );
  return {
    ...toVisitBookingFieldsResponse(booking),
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
  };
}
