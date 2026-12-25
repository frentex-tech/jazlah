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

/** The feed jobs (feed.md §7): expiry every 5 minutes, the expiring-soon push every 15 minutes. */
@Injectable()
export class FeedScheduler implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(FeedScheduler.name);
  private schedules: JobScheduleHandle[] = [];

  constructor(
    @InjectQueue(QUEUE_NAMES.feedExpiry) private readonly expiry: Queue,
    @InjectQueue(QUEUE_NAMES.feedExpiringSoon)
    private readonly expiringSoon: Queue,
  ) {}

  onApplicationBootstrap(): void {
    this.schedules = [
      keepJobScheduled(
        this.expiry,
        {
          schedulerId: 'feed-expiry',
          jobName: 'expire',
          everyMs: 300_000,
          refreshEveryMs: 300_000,
        },
        this.logger,
      ),
      keepJobScheduled(
        this.expiringSoon,
        {
          schedulerId: 'feed-expiring-soon',
          jobName: 'expiring-soon',
          everyMs: 900_000,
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
