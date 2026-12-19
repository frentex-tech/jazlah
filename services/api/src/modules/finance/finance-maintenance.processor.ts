import { Processor } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { ProcessFinanceFeedUseCase } from './application/process-finance-feed.use-case';
import { SchedulePayoutsUseCase } from './application/schedule-payouts.use-case';
import { FINANCE_JOBS } from './finance-jobs.constants';

/** Runs the finance schedules: recording order sales and refunds in the stores' ledger, and the weekly payouts. */
@Processor(QUEUE_NAMES.financeMaintenance)
export class FinanceMaintenanceProcessor extends JobProcessor {
  constructor(
    private readonly feed: ProcessFinanceFeedUseCase,
    private readonly payouts: SchedulePayoutsUseCase,
  ) {
    super();
  }

  protected async handle(job: Job<unknown>): Promise<void> {
    if (job.name === FINANCE_JOBS.ledgerFeed.jobName) await this.feed.execute();
    if (job.name === FINANCE_JOBS.payouts.jobName) await this.payouts.execute();
  }
}
