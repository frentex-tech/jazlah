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
  private schedules: JobScheduleHandle[] = [];
  constructor(
    @InjectQueue(QUEUE_NAMES.notificationMaintenance)
    private readonly queue: Queue,
    @InjectQueue(QUEUE_NAMES.notificationRetention)
    private readonly retention: Queue,
    @InjectQueue(QUEUE_NAMES.campaigns)
    private readonly campaigns: Queue,
  ) {}
  onApplicationBootstrap(): void {
    this.schedules = [
      keepJobScheduled(
        this.queue,
        {
          schedulerId: 'notification-recovery',
          jobName: 'scan',
          everyMs: 30_000,
          refreshEveryMs: 300_000,
        },
        this.logger,
      ),
      keepJobScheduled(
        this.retention,
        {
          schedulerId: 'notification-retention',
          jobName: 'purge',
          everyMs: 3_600_000,
          refreshEveryMs: 300_000,
        },
        this.logger,
      ),
      keepJobScheduled(
        this.campaigns,
        {
          schedulerId: 'campaign-run',
          jobName: 'run',
          everyMs: 30_000,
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
