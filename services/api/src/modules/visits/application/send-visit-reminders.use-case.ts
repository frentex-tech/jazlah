import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { FeatureFlagsService } from '@modules/settings';
import {
  VISIT_BOOKING_NOTICES,
  type VisitBookingNotices,
} from '../domain/ports/visit-booking-notices.port';
import {
  VISIT_BOOKING_PARTIES,
  type VisitBookingParties,
} from '../domain/ports/visit-booking-parties.port';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import { VISIT_BOOKING_RULES } from '../domain/visit-booking-rules.constants';

/**
 * The reminders job's body (visits.md §7.2), nothing while `visits` is off. Each `booked`
 * booking starting within 24 h, locked and checked again: `visit_reminder_24h` when
 * `startsAt − 24 h ≤ now < startsAt − 2 h` and it was booked before `startsAt − 24 h`;
 * `visit_reminder_2h` when `startsAt − 2 h ≤ now < startsAt` and it was booked before
 * `startsAt − 2 h`. The outbox keys send each once. Returns how many it wrote (repeats included).
 */
@Injectable()
export class SendVisitRemindersUseCase {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<
      VisitBookingRepository,
      'bookedStartingBetween' | 'lockForWrite'
    >,
    @Inject(VISIT_BOOKING_PARTIES)
    private readonly parties: Pick<VisitBookingParties, 'vendorsOf'>,
    @Inject(VISIT_BOOKING_NOTICES)
    private readonly notices: Pick<
      VisitBookingNotices,
      'reminder24h' | 'reminder2h'
    >,
    @Inject(FeatureFlagsService)
    private readonly features: Pick<FeatureFlagsService, 'isEnabled'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<number> {
    if (!(await this.features.isEnabled('visits'))) return 0;
    const now = this.clock.now();
    const { reminder24hMs, reminder2hMs } = VISIT_BOOKING_RULES;
    let sent = 0;
    const ids = await this.bookings.bookedStartingBetween(
      now,
      new Date(now.getTime() + reminder24hMs),
    );
    for (const id of ids) {
      const wrote = await this.transactions.run(async () => {
        const booking = await this.bookings.lockForWrite(id);
        if (booking?.status !== 'booked' || booking.bookedAt === null)
          return false;
        const starts = booking.startsAt.getTime();
        const at = now.getTime();
        const booked = booking.bookedAt.getTime();
        const kind =
          at >= starts - reminder2hMs && at < starts
            ? booked < starts - reminder2hMs
              ? 'reminder2h'
              : null
            : at >= starts - reminder24hMs && booked < starts - reminder24hMs
              ? 'reminder24h'
              : null;
        if (kind === null) return false;
        const vendor = (await this.parties.vendorsOf([booking.vendorId])).get(
          booking.vendorId,
        );
        if (vendor === undefined) return false;
        await this.notices[kind](booking, vendor.name);
        return true;
      });
      if (wrote) sent += 1;
    }
    return sent;
  }
}
