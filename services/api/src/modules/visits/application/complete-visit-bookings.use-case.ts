import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import {
  VISIT_EARNINGS,
  type VisitEarnings,
} from '../domain/ports/visit-earnings.port';
import { visitBookingFeeCredit } from '../domain/visit-booking-fee-credit';
import { VISIT_BOOKING_RULES } from '../domain/visit-booking-rules.constants';
import type { VisitBooking } from '../domain/visit-booking.type';
import { paidFeeOf, visitFeeEarning } from '../domain/visit-earnings-of';

const DAY_MS = 24 * 3_600_000;

/**
 * The completion job's body (visits.md D5, §7.2; runs whatever the flag), each booking
 * locked and checked again: `checked_in` with its day before today (Riyadh) →
 * `completed`; `booked` with its day two or more days before today → `no_show`. Seats
 * stay taken. The vendor earns the paid fee (E1, §4.4) on a no-show, on completing a
 * credit-off booking, and, for a credit-on booking, once its credit lapsed (7 days after
 * completion) with no animal ever having taken it. Returns how many it moved.
 */
@Injectable()
export class CompleteVisitBookingsUseCase {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<
      VisitBookingRepository,
      'toClose' | 'lockForWrite' | 'update' | 'creditLapsed'
    >,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<ReservedAnimalRepository, 'hasTakenCredit'>,
    @Inject(VISIT_EARNINGS) private readonly earnings: VisitEarnings,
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
          const completed = await this.bookings.update(id, {
            status: 'completed',
            completedAt: now,
          });
          if (!completed.feeCreditAvailable) await this.earnFee(completed);
          return true;
        }
        if (booking?.status === 'booked' && booking.date <= lastNoShowDay) {
          await this.earnFee(
            await this.bookings.update(id, {
              status: 'no_show',
              noShowAt: now,
            }),
          );
          return true;
        }
        return false;
      });
      if (done) moved += 1;
    }
    await this.earnLapsedCredits(now);
    return moved;
  }

  /**
   * E1 for credit-on bookings whose credit ended unused. The outbox key makes a
   * rerun write nothing twice.
   */
  private async earnLapsedCredits(now: Date): Promise<void> {
    const upTo = new Date(now.getTime() - VISIT_BOOKING_RULES.feeCreditMs);
    // shortcut: looks back 30 days past the lapse, so a job down longer misses E1; widen it if that can happen.
    const after = new Date(upTo.getTime() - 30 * DAY_MS);
    for (const id of await this.bookings.creditLapsed(after, upTo)) {
      await this.transactions.run(async () => {
        const booking = await this.bookings.lockForWrite(id);
        if (
          booking?.status !== 'completed' ||
          !booking.feeCreditAvailable ||
          visitBookingFeeCredit(booking, now) > 0 ||
          (await this.animals.hasTakenCredit(id))
        )
          return;
        await this.earnFee(booking);
      });
    }
  }

  private async earnFee(booking: VisitBooking): Promise<void> {
    const entry = visitFeeEarning(booking, paidFeeOf(booking));
    if (entry !== null) await this.earnings.earned(entry);
  }
}
