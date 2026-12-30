import { toVisitTimeOfDay } from '../domain/to-visit-time-of-day';
import { visitBookingFeeCredit } from '../domain/visit-booking-fee-credit';
import type { VisitBooking } from '../domain/visit-booking.type';
import type { VisitBookingFieldsResponseDto } from './dto/visit-booking-fields-response.dto';

/** The fields every audience's booking shows (visits.md §3.4), read at `now`; no credit left once an animal took it. */
export function toVisitBookingFieldsResponse(
  booking: VisitBooking,
  now: Date,
  creditTaken: boolean,
): VisitBookingFieldsResponseDto {
  return {
    id: booking.id,
    number: `VS-${booking.number}`,
    status: booking.status,
    date: booking.date,
    start: toVisitTimeOfDay(booking.startMinute),
    end: toVisitTimeOfDay(booking.endMinute),
    startsAt: booking.startsAt,
    endsAt: booking.endsAt,
    visitors: booking.visitors,
    feeHalalas: booking.feeHalalas,
    feeCreditAvailable: booking.feeCreditAvailable,
    feeCreditHalalas: creditTaken ? 0 : visitBookingFeeCredit(booking, now),
    paidWith: booking.feePaidWith,
    feePaidAt: booking.feePaidAt,
    cancelledBy: booking.cancelledBy,
    cancelReason: booking.cancelReason,
    refundHalalas: booking.refundHalalas,
    refundStatus: booking.refundStatus,
    bookedAt: booking.bookedAt,
    checkedInAt: booking.checkedInAt,
    completedAt: booking.completedAt,
    cancelledAt: booking.cancelledAt,
    noShowAt: booking.noShowAt,
    createdAt: booking.createdAt,
  };
}
