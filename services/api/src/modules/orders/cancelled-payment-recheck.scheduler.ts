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
import { CANCELLED_PAYMENT_RECHECK } from './cancelled-payment-recheck.constants';

/** Keeps the cancelled-payment re-check job scheduled (shared in Redis; `keepJobScheduled`). */
@Injectable()
export class CancelledPaymentRecheckScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(CancelledPaymentRecheckScheduler.name);
  private schedule: JobScheduleHandle | undefined;

  constructor(
    @InjectQueue(QUEUE_NAMES.cancelledPaymentRecheck)
    private readonly queue: Queue,
  ) {}

  onApplicationBootstrap(): void {
    this.schedule = keepJobScheduled(
      this.queue,
      {
        schedulerId: CANCELLED_PAYMENT_RECHECK.schedulerId,
        jobName: CANCELLED_PAYMENT_RECHECK.jobName,
        everyMs: CANCELLED_PAYMENT_RECHECK.everyMs,
      },
      this.logger,
    );
  }

  onModuleDestroy(): void {
    this.schedule?.stop();
  }
}
