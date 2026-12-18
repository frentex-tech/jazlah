import { Processor } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { ExpirePointsUseCase } from './application/expire-points.use-case';
import { ProcessOrderPointsFeedUseCase } from './application/process-order-points-feed.use-case';
import { LOYALTY_JOBS } from './loyalty-jobs.constants';

/** Runs the loyalty schedules: applying order events (earn, reversal) and expiring points. */
@Processor(QUEUE_NAMES.loyaltyMaintenance)
export class LoyaltyMaintenanceProcessor extends JobProcessor {
  constructor(
    private readonly feed: ProcessOrderPointsFeedUseCase,
    private readonly expire: ExpirePointsUseCase,
  ) {
    super();
  }

  protected async handle(job: Job<unknown>): Promise<void> {
    if (job.name === LOYALTY_JOBS.orderPoints.jobName)
      await this.feed.execute();
    else if (job.name === LOYALTY_JOBS.expiry.jobName)
      await this.expire.execute();
  }
}
