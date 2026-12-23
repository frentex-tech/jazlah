import { InjectQueue } from '@nestjs/bullmq';
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import type { Queue } from 'bullmq';
import { keepJobScheduled } from '@infra/queue/keep-job-scheduled';
import type { JobScheduleHandle } from '@infra/queue/job-schedule-handle.type';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';

/** The occasion jobs (contract §10): quote expiry every minute, balance due and reminders every 5 minutes. */
@Injectable()
export class OccasionsScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(OccasionsScheduler.name);
  private schedules: JobScheduleHandle[] = [];

  constructor(
    @InjectQueue(QUEUE_NAMES.occasionQuoteExpiry) private readonly queue: Queue,
    @InjectQueue(QUEUE_NAMES.occasionBalanceDue)
    private readonly balanceDue: Queue,
    @InjectQueue(QUEUE_NAMES.occasionReminders)
    private readonly reminders: Queue,
  ) {}

  onApplicationBootstrap(): void {
    this.schedules = [
      keepJobScheduled(
        this.queue,
        {
          schedulerId: 'occasion-quote-expiry',
          jobName: 'expire-quotes',
          everyMs: 60_000,
          refreshEveryMs: 300_000,
        },
        this.logger,
      ),
      keepJobScheduled(
        this.balanceDue,
        {
          schedulerId: 'occasion-balance-due',
          jobName: 'balance-due',
          everyMs: 300_000,
          refreshEveryMs: 300_000,
        },
        this.logger,
      ),
      keepJobScheduled(
        this.reminders,
        {
          schedulerId: 'occasion-reminders',
          jobName: 'reminders',
          everyMs: 300_000,
          refreshEveryMs: 300_000,
        },
        this.logger,
      ),
    ];
  }

  onModuleDestroy(): void {
    for (const schedule of this.schedules) schedule.stop();
  }
}
