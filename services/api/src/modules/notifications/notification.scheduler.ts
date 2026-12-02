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
@Injectable()
export class NotificationScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(NotificationScheduler.name);
  private schedule: JobScheduleHandle | undefined;
  constructor(
    @InjectQueue(QUEUE_NAMES.notificationMaintenance)
    private readonly queue: Queue,
  ) {}
  onApplicationBootstrap(): void {
    this.schedule = keepJobScheduled(
      this.queue,
      {
        schedulerId: 'notification-recovery',
        jobName: 'scan',
        everyMs: 30_000,
      },
      this.logger,
    );
  }
  onModuleDestroy(): void {
    this.schedule?.stop();
  }
}
