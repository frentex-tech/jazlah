import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import type { VisitBookingDetailView } from './visit-booking-detail-view.type';
import { VisitBookingViews } from './visit-booking-views';

/**
 * One booking for the vendor (`vendorId`: its own, and only once it reached `booked`,
 * §5.3) or the admin (`vendorId` null: any). NOT_FOUND otherwise.
 */
@Injectable()
export class GetVisitBookingUseCase {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<VisitBookingRepository, 'find'>,
    @Inject(VisitBookingViews)
    private readonly views: Pick<VisitBookingViews, 'one'>,
  ) {}

  async execute(
    vendorId: string | null,
    bookingId: string,
  ): Promise<VisitBookingDetailView> {
    const booking = await this.bookings.find(bookingId);
    if (
      booking === null ||
      (vendorId !== null &&
        (booking.vendorId !== vendorId || booking.bookedAt === null))
    )
      throw new AppError(ErrorCode.NOT_FOUND);
    return this.views.one(booking);
  }
}
