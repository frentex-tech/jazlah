import type { VisitBooking as VisitBookingRow } from '@infra/database/generated/prisma/client';
import type { VisitBookingStatus } from '../domain/visit-booking-status.type';
import type { VisitBooking } from '../domain/visit-booking.type';
import { VisitScheduleMapper } from './visit-schedule.mapper';

/** A `visit_bookings` row as the domain reads it; the text columns are checked by the table. */
export function toVisitBooking(row: VisitBookingRow): VisitBooking {
  return {
    id: row.id,
    number: row.number,
    userId: row.userId,
    vendorId: row.vendorId,
    date: VisitScheduleMapper.toCalendarDate(row.date),
    startMinute: row.startMinute,
    endMinute: row.endMinute,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    visitors: row.visitors,
    status: row.status as VisitBookingStatus,
    feeHalalas: row.feeHalalas,
    feeCreditAvailable: row.feeCreditAvailable,
    feePaidWith: row.feePaidWith as VisitBooking['feePaidWith'],
    feePaidAt: row.feePaidAt,
    paymentExpiresAt: row.paymentExpiresAt,
    bookedAt: row.bookedAt,
    checkedInAt: row.checkedInAt,
    completedAt: row.completedAt,
    cancelledAt: row.cancelledAt,
    noShowAt: row.noShowAt,
    cancelledBy: row.cancelledBy as VisitBooking['cancelledBy'],
    cancelReason: row.cancelReason,
    refundHalalas: row.refundHalalas,
    refundStatus: row.refundStatus as VisitBooking['refundStatus'],
    createdAt: row.createdAt,
  };
}
