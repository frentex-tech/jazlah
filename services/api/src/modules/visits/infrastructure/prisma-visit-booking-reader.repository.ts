import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { VISIT_BOOKING_STATUSES } from '../domain/visit-booking-statuses.constants';
import type { VisitBookingStatus } from '../domain/visit-booking-status.type';
import type { VisitBookingSummary } from '../domain/visit-booking-summary.type';
import type { VisitBookingReader } from '../domain/ports/visit-booking-reader.port';

/**
 * `VisitBookingReader` on `visit_bookings` (#167, until VIS-API-1's booking repository
 * provides it). ASSUMPTION: `feeCreditHalalas` (visits.md §3.4) is the fee when
 * `fee_credit_available`, paid (`fee_paid_at` set), not refunded (`refund_status` null)
 * and `checked_in` or `completed`; else 0.
 */
@Injectable()
export class PrismaVisitBookingReader implements VisitBookingReader {
  constructor(private readonly db: DbContext) {}

  async findForVendor(
    bookingId: string,
    vendorId: string,
  ): Promise<VisitBookingSummary | null> {
    try {
      const row = await this.db.client.visitBooking.findFirst({
        where: { id: bookingId, vendorId },
        select: {
          id: true,
          vendorId: true,
          userId: true,
          status: true,
          feeHalalas: true,
          feeCreditAvailable: true,
          feePaidAt: true,
          refundStatus: true,
        },
      });
      if (row === null) return null;
      const status = toStatus(row.status);
      const creditable =
        row.feeCreditAvailable &&
        row.feePaidAt !== null &&
        row.refundStatus === null &&
        (status === 'checked_in' || status === 'completed');
      return {
        id: row.id,
        vendorId: row.vendorId,
        userId: row.userId,
        status,
        feeCreditHalalas: creditable ? row.feeHalalas : 0,
      };
    } catch (error) {
      mapPrismaError(error);
    }
  }
}

/** A stored booking status; the table's check allows only these, so another is a broken row. */
function toStatus(value: string): VisitBookingStatus {
  const status = VISIT_BOOKING_STATUSES.find((s) => s === value);
  if (status === undefined) {
    throw new Error(`Visit booking status outside its check: ${value}`);
  }
  return status;
}
