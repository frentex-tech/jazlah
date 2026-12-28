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

/** Runs the reserved-animal deposit job every minute (animals.md §7). */
@Injectable()
export class VisitsScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(VisitsScheduler.name);
  private schedule: JobScheduleHandle | null = null;

  constructor(
    @InjectQueue(QUEUE_NAMES.visitsAnimalDepositExpiry)
    private readonly queue: Queue,
  ) {}

  onApplicationBootstrap(): void {
    this.schedule = keepJobScheduled(
      this.queue,
      {
        schedulerId: 'visits-animal-deposit-expiry',
        jobName: 'animal-deposit-expiry',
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
