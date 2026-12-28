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
import { VENDOR_APPLICATION_MESSAGES } from './application/vendor-application-messages.constants';

/** Keeps the vendor application messages relay scheduled every 30 seconds. */
@Injectable()
export class VendorApplicationMessagesScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(VendorApplicationMessagesScheduler.name);
  private schedule: JobScheduleHandle | undefined;

  constructor(
    @InjectQueue(QUEUE_NAMES.vendorApplicationMessages)
    private readonly queue: Queue,
  ) {}

  onApplicationBootstrap(): void {
    this.schedule = keepJobScheduled(
      this.queue,
      { ...VENDOR_APPLICATION_MESSAGES.job, refreshEveryMs: 300_000 },
      this.logger,
    );
  }

  onModuleDestroy(): void {
    this.schedule?.stop();
  }
}
