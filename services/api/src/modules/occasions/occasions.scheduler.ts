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

/** Expires occasion quotes that ran out, every minute (contract §10). */
@Injectable()
export class OccasionsScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(OccasionsScheduler.name);
  private schedule: JobScheduleHandle | null = null;

  constructor(
    @InjectQueue(QUEUE_NAMES.occasionQuoteExpiry) private readonly queue: Queue,
  ) {}

  onApplicationBootstrap(): void {
    this.schedule = keepJobScheduled(
      this.queue,
      {
        schedulerId: 'occasion-quote-expiry',
        jobName: 'expire-quotes',
        everyMs: 60_000,
        refreshEveryMs: 300_000,
      },
      this.logger,
    );
  }

  onModuleDestroy(): void {
    this.schedule?.stop();
  }
}
