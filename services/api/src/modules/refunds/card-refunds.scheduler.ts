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
import { CARD_REFUNDS } from './card-refunds.constants';

/** Keeps the card-refunds job scheduled every minute (shared in Redis; `keepJobScheduled`). */
@Injectable()
export class CardRefundsScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(CardRefundsScheduler.name);
  private schedule: JobScheduleHandle | undefined;

  constructor(
    @InjectQueue(QUEUE_NAMES.cardRefunds) private readonly queue: Queue,
  ) {}

  onApplicationBootstrap(): void {
    this.schedule = keepJobScheduled(
      this.queue,
      {
        schedulerId: CARD_REFUNDS.schedulerId,
        jobName: CARD_REFUNDS.jobName,
        everyMs: CARD_REFUNDS.everyMs,
      },
      this.logger,
    );
  }

  onModuleDestroy(): void {
    this.schedule?.stop();
  }
}
