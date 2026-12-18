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
import { LOYALTY_JOBS } from './loyalty-jobs.constants';

/** Keeps the loyalty schedules (LOYALTY_JOBS) registered in Redis. */
@Injectable()
export class LoyaltyScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(LoyaltyScheduler.name);
  private schedules: JobScheduleHandle[] = [];

  constructor(
    @InjectQueue(QUEUE_NAMES.loyaltyMaintenance) private readonly queue: Queue,
  ) {}

  onApplicationBootstrap(): void {
    this.schedules = [LOYALTY_JOBS.orderPoints, LOYALTY_JOBS.expiry].map(
      (schedule) =>
        keepJobScheduled(
          this.queue,
          { ...schedule, refreshEveryMs: 300_000 },
          this.logger,
        ),
    );
  }

  onModuleDestroy(): void {
    for (const schedule of this.schedules) schedule.stop();
  }
}
