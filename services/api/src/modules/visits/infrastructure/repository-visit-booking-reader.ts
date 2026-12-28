import { Inject, Injectable } from '@nestjs/common';
import type { VisitBookingReader } from '../domain/ports/visit-booking-reader.port';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import type { VisitBookingSummary } from '../domain/visit-booking-summary.type';
import { visitBookingFeeCredit } from '../domain/visit-booking-fee-credit';

/** `VisitBookingReader` (for #167) on the bookings repository. */
@Injectable()
export class RepositoryVisitBookingReader implements VisitBookingReader {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<VisitBookingRepository, 'find'>,
  ) {}

  async findForVendor(
    bookingId: string,
    vendorId: string,
  ): Promise<VisitBookingSummary | null> {
    const booking = await this.bookings.find(bookingId);
    if (booking === null || booking.vendorId !== vendorId) return null;
    return {
      id: booking.id,
      vendorId: booking.vendorId,
      userId: booking.userId,
      status: booking.status,
      feeCreditHalalas: visitBookingFeeCredit(booking),
    };
  }
}
