import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import type { VisitBookingDetailView } from './visit-booking-detail-view.type';
import { VisitBookingViews } from './visit-booking-views';

/** One of the customer's bookings (visits.md §5.2); NOT_FOUND for an unknown id or another customer's. */
@Injectable()
export class GetMyVisitBookingUseCase {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<VisitBookingRepository, 'find'>,
    @Inject(VisitBookingViews)
    private readonly views: Pick<VisitBookingViews, 'one'>,
  ) {}

  async execute(
    userId: string,
    bookingId: string,
  ): Promise<VisitBookingDetailView> {
    const booking = await this.bookings.find(bookingId);
    if (booking === null || booking.userId !== userId)
      throw new AppError(ErrorCode.NOT_FOUND);
    return this.views.one(booking);
  }
}
