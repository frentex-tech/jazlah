import { InjectQueue } from '@nestjs/bullmq';
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import type { Queue } from 'bullmq';
import type { JobScheduleHandle } from '@infra/queue/job-schedule-handle.type';
import { keepJobScheduled } from '@infra/queue/keep-job-scheduled';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';

/** The visit booking jobs (visits.md §7.2): payment expiry and refunds every minute, reminders every 5 minutes, completion every 15. */
@Injectable()
export class VisitBookingsScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(VisitBookingsScheduler.name);
  private schedules: JobScheduleHandle[] = [];

  constructor(
    @InjectQueue(QUEUE_NAMES.visitPaymentExpiry)
    private readonly expiry: Queue,
    @InjectQueue(QUEUE_NAMES.visitReminders) private readonly reminders: Queue,
    @InjectQueue(QUEUE_NAMES.visitCompletion)
    private readonly completion: Queue,
    @InjectQueue(QUEUE_NAMES.visitRefunds) private readonly refunds: Queue,
  ) {}

  onApplicationBootstrap(): void {
    this.schedules = (
      [
        [this.expiry, 'visit-payment-expiry', 'expire', 60_000],
        [this.reminders, 'visit-reminders', 'reminders', 300_000],
        [this.completion, 'visit-completion', 'complete', 900_000],
        [this.refunds, 'visit-refunds', 'refund', 60_000],
      ] as const
    ).map(([queue, schedulerId, jobName, everyMs]) =>
      keepJobScheduled(
        queue,
        { schedulerId, jobName, everyMs, refreshEveryMs: 300_000 },
        this.logger,
      ),
    );
  }

  onModuleDestroy(): void {
    for (const schedule of this.schedules) schedule.stop();
  }
}
