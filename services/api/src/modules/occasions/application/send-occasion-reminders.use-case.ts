import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { OCCASION_REMINDER_MINUTE } from '../domain/occasion-reminder-minute.constants';
import { OCCASION_REMINDER_STATUSES } from '../domain/occasion-reminder-statuses.constants';
import {
  OCCASION_NOTICES,
  type OccasionNotices,
} from '../domain/ports/occasion-notices.port';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';

/**
 * The reminders job's body (contract §10; runs whatever the flag). From 09:00 Riyadh to
 * the end of that Riyadh day, `occasion_reminder_d3` to the requests in `deposit_paid` or
 * `scheduled` whose event is 3 days later and `occasion_reminder_d1` to those whose event
 * is the next day. Every run of the day sends again and the outbox key (request + event
 * day) keeps one of each, so a missed run is caught up the same day; a day missed whole is
 * not (its d3 would be stale). Returns how many requests it reminded (repeats included).
 */
@Injectable()
export class SendOccasionRemindersUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'listForReminder' | 'lockForWrite'
    >,
    @Inject(OCCASION_NOTICES) private readonly notices: OccasionNotices,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<number> {
    const now = this.clock.now();
    if (RiyadhCalendar.minuteOfDay(now) < OCCASION_REMINDER_MINUTE) return 0;
    const today = RiyadhCalendar.dateOf(now);
    let reminded = 0;
    for (const [days, kind] of [
      [3, 'reminderD3'],
      [1, 'reminderD1'],
    ] as const) {
      const eventDate = RiyadhCalendar.addDays(today, days);
      for (const id of await this.requests.listForReminder(eventDate)) {
        const sent = await this.transactions.run(async () => {
          const request = await this.requests.lockForWrite(id);
          if (
            request === null ||
            request.eventDate !== eventDate ||
            !(OCCASION_REMINDER_STATUSES as readonly string[]).includes(
              request.status,
            )
          )
            return false;
          await this.notices[kind](request);
          return true;
        });
        if (sent) reminded += 1;
      }
    }
    return reminded;
  }
}
