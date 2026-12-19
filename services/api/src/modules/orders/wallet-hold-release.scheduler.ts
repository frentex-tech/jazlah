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
import { WALLET_HOLD_RELEASE } from './wallet-hold-release.constants';

/** Keeps the wallet-hold-release job scheduled every minute (shared in Redis; `keepJobScheduled`). */
@Injectable()
export class WalletHoldReleaseScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(WalletHoldReleaseScheduler.name);
  private schedule: JobScheduleHandle | undefined;

  constructor(
    @InjectQueue(QUEUE_NAMES.walletHoldRelease) private readonly queue: Queue,
  ) {}

  onApplicationBootstrap(): void {
    this.schedule = keepJobScheduled(
      this.queue,
      {
        schedulerId: WALLET_HOLD_RELEASE.schedulerId,
        jobName: WALLET_HOLD_RELEASE.jobName,
        everyMs: WALLET_HOLD_RELEASE.everyMs,
      },
      this.logger,
    );
  }

  onModuleDestroy(): void {
    this.schedule?.stop();
  }
}
