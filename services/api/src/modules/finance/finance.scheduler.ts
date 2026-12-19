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
import { FINANCE_JOBS } from './finance-jobs.constants';

/** Keeps the finance schedules (FINANCE_JOBS) registered in Redis. */
@Injectable()
export class FinanceScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(FinanceScheduler.name);
  private schedules: JobScheduleHandle[] = [];

  constructor(
    @InjectQueue(QUEUE_NAMES.financeMaintenance) private readonly queue: Queue,
  ) {}

  onApplicationBootstrap(): void {
    this.schedules = [FINANCE_JOBS.ledgerFeed, FINANCE_JOBS.payouts].map(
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
