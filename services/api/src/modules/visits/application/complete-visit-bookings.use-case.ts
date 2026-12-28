import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';

/**
 * The completion job's body (visits.md D5, §7.2; runs whatever the flag), each booking
 * locked and checked again: `checked_in` with its day before today (Riyadh) →
 * `completed`; `booked` with its day two or more days before today → `no_show`. Seats
 * stay taken. Returns how many it moved.
 */
@Injectable()
export class CompleteVisitBookingsUseCase {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<
      VisitBookingRepository,
      'toClose' | 'lockForWrite' | 'update'
    >,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<number> {
    const now = this.clock.now();
    const today = RiyadhCalendar.dateOf(now);
    const lastNoShowDay = RiyadhCalendar.addDays(today, -2);
    let moved = 0;
    for (const id of await this.bookings.toClose(today, lastNoShowDay)) {
      const done = await this.transactions.run(async () => {
        const booking = await this.bookings.lockForWrite(id);
        if (booking?.status === 'checked_in' && booking.date < today) {
          await this.bookings.update(id, {
            status: 'completed',
            completedAt: now,
          });
          return true;
        }
        if (booking?.status === 'booked' && booking.date <= lastNoShowDay) {
          await this.bookings.update(id, { status: 'no_show', noShowAt: now });
          return true;
        }
        return false;
      });
      if (done) moved += 1;
    }
    return moved;
  }
}
