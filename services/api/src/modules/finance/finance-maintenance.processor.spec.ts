import type { Job } from 'bullmq';
import type { ProcessFinanceFeedUseCase } from './application/process-finance-feed.use-case';
import type { SchedulePayoutsUseCase } from './application/schedule-payouts.use-case';
import { FinanceMaintenanceProcessor } from './finance-maintenance.processor';
import { FINANCE_JOBS } from './finance-jobs.constants';

class TestableProcessor extends FinanceMaintenanceProcessor {
  run(name: string): Promise<void> {
    return this.handle({ name } as Job<unknown>);
  }
}

describe('FinanceMaintenanceProcessor', () => {
  it('runs each use case for its job name only', async () => {
    const calls: string[] = [];
    const processor = new TestableProcessor(
      {
        execute: () => Promise.resolve(void calls.push('feed')),
      } as ProcessFinanceFeedUseCase,
      {
        execute: () => Promise.resolve(void calls.push('payouts')),
      } as SchedulePayoutsUseCase,
    );

    await processor.run(FINANCE_JOBS.ledgerFeed.jobName);
    await processor.run(FINANCE_JOBS.payouts.jobName);
    await processor.run('unknown');

    expect(calls).toEqual(['feed', 'payouts']);
  });
});
