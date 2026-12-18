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

/** Ends expired share holds every minute. */
@Injectable()
export class CharityScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(CharityScheduler.name);
  private schedule: JobScheduleHandle | null = null;

  constructor(
    @InjectQueue(QUEUE_NAMES.charityMaintenance) private readonly queue: Queue,
  ) {}

  onApplicationBootstrap(): void {
    this.schedule = keepJobScheduled(
      this.queue,
      {
        schedulerId: 'charity-expire-holds',
        jobName: 'expire-holds',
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
