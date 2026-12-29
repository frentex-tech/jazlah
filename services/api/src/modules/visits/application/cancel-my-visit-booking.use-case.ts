import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import { visitBookingCustomerActions } from '../domain/visit-booking-customer-actions';
import type { VisitBookingDetailView } from './visit-booking-detail-view.type';
import { VisitBookingCanceller } from './visit-booking-canceller';
import { VisitBookingViews } from './visit-booking-views';

/**
 * The customer cancels their booking (visits.md §5.2) under its lock: from
 * `pending_payment`, or `booked` before `startsAt`, refunding what §4.2 gives (the whole
 * fee at least 24 h before, else nothing). A repeat on a cancelled booking answers it and
 * refunds nothing more. NOT_FOUND for another customer's; VISIT_ACTION_NOT_ALLOWED otherwise.
 */
@Injectable()
export class CancelMyVisitBookingUseCase {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<VisitBookingRepository, 'lockForWrite'>,
    @Inject(VisitBookingCanceller)
    private readonly canceller: Pick<VisitBookingCanceller, 'cancel'>,
    @Inject(VisitBookingViews)
    private readonly views: Pick<VisitBookingViews, 'one'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    userId: string,
    bookingId: string,
    reason: string | null,
  ): Promise<VisitBookingDetailView> {
    const booking = await this.transactions.run(async () => {
      const locked = await this.bookings.lockForWrite(bookingId);
      if (locked === null || locked.userId !== userId)
        throw new AppError(ErrorCode.NOT_FOUND);
      if (locked.status === 'cancelled') return locked;
      const now = this.clock.now();
      if (!visitBookingCustomerActions(locked, now).includes('cancel'))
        throw new AppError(ErrorCode.VISIT_ACTION_NOT_ALLOWED, {
          details: { status: locked.status, action: 'cancel' },
        });
      return this.canceller.cancel(locked, 'customer', reason, now);
    });
    return this.views.one(booking);
  }
}
