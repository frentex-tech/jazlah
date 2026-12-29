import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import {
  VISIT_EARNINGS,
  type VisitEarnings,
} from '../domain/ports/visit-earnings.port';
import { paidFeeOf, visitFeeEarning } from '../domain/visit-earnings-of';
import type { VisitBookingVendorAction } from '../domain/visit-booking-vendor-action.type';
import { visitBookingVendorActions } from '../domain/visit-booking-vendor-actions';
import type { VisitBooking } from '../domain/visit-booking.type';
import type { VisitBookingDetailView } from './visit-booking-detail-view.type';
import { visitBookingMomentOf } from './visit-booking-moment-of';
import { VisitBookingCanceller } from './visit-booking-canceller';
import { VisitBookingViews } from './visit-booking-views';

const DONE: Readonly<
  Record<VisitBookingVendorAction, (b: VisitBooking) => boolean>
> = {
  check_in: (booking) => booking.status === 'checked_in',
  no_show: (booking) => booking.status === 'no_show',
  cancel: (booking) =>
    booking.status === 'cancelled' && booking.cancelledBy === 'vendor',
};

/**
 * A vendor's check-in, no-show or cancel of its own booking (visits.md §5.3), under the
 * booking's lock, whatever `visitsEnabled` (D4). A repeat in the state it left answers the
 * booking with no second effect; an action the vendor can't use now is
 * VISIT_ACTION_NOT_ALLOWED `{status, action}`. A cancel refunds the paid fee in full and
 * notifies the customer; a no-show earns the vendor the paid fee (E1, §4.4), in the same
 * transaction. NOT_FOUND for another vendor's booking or one never `booked`.
 */
@Injectable()
export class ActOnVendorVisitBookingUseCase {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<
      VisitBookingRepository,
      'lockForWrite' | 'update'
    >,
    @Inject(VisitBookingCanceller)
    private readonly canceller: Pick<VisitBookingCanceller, 'cancel'>,
    @Inject(VisitBookingViews)
    private readonly views: Pick<VisitBookingViews, 'one'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(VISIT_EARNINGS) private readonly earnings: VisitEarnings,
  ) {}

  async execute(
    vendorId: string,
    bookingId: string,
    action: VisitBookingVendorAction,
    reason: string | null = null,
  ): Promise<VisitBookingDetailView> {
    const booking = await this.transactions.run(async () => {
      const locked = await this.bookings.lockForWrite(bookingId);
      if (
        locked === null ||
        locked.vendorId !== vendorId ||
        locked.bookedAt === null
      )
        throw new AppError(ErrorCode.NOT_FOUND);
      if (DONE[action](locked)) return locked;
      const moment = visitBookingMomentOf(this.clock.now());
      if (!visitBookingVendorActions(locked, moment).includes(action))
        throw new AppError(ErrorCode.VISIT_ACTION_NOT_ALLOWED, {
          details: { status: locked.status, action },
        });
      if (action === 'cancel')
        return this.canceller.cancel(locked, 'vendor', reason, moment.now);
      if (action === 'check_in')
        return this.bookings.update(locked.id, {
          status: 'checked_in',
          checkedInAt: moment.now,
        });
      const missed = await this.bookings.update(locked.id, {
        status: 'no_show',
        noShowAt: moment.now,
      });
      const earned = visitFeeEarning(missed, paidFeeOf(missed));
      if (earned !== null) await this.earnings.earned(earned);
      return missed;
    });
    return this.views.one(booking);
  }
}
