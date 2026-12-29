import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { VisitBookingReader } from '../domain/ports/visit-booking-reader.port';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import type { VisitBooking } from '../domain/visit-booking.type';
import type { VisitBookingSummary } from '../domain/visit-booking-summary.type';
import { visitBookingFeeCredit } from '../domain/visit-booking-fee-credit';

/** `VisitBookingReader` (for #167) on the bookings repository. */
@Injectable()
export class RepositoryVisitBookingReader implements VisitBookingReader {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<
      VisitBookingRepository,
      'find' | 'lockForWrite'
    >,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async findForVendor(
    bookingId: string,
    vendorId: string,
  ): Promise<VisitBookingSummary | null> {
    return this.summaryOf(await this.bookings.find(bookingId), vendorId);
  }

  async lockForVendor(
    bookingId: string,
    vendorId: string,
  ): Promise<VisitBookingSummary | null> {
    return this.summaryOf(
      await this.bookings.lockForWrite(bookingId),
      vendorId,
    );
  }

  private summaryOf(
    booking: VisitBooking | null,
    vendorId: string,
  ): VisitBookingSummary | null {
    if (booking === null || booking.vendorId !== vendorId) return null;
    return {
      id: booking.id,
      number: booking.number,
      vendorId: booking.vendorId,
      userId: booking.userId,
      status: booking.status,
      feeHalalas: booking.feeHalalas,
      feeCreditHalalas: visitBookingFeeCredit(booking, this.clock.now()),
    };
  }
}
