import type { Job } from 'bullmq';
import type { ProcessFinanceFeedUseCase } from './application/process-finance-feed.use-case';
import { FinanceMaintenanceProcessor } from './finance-maintenance.processor';
import { FINANCE_JOBS } from './finance-jobs.constants';

class TestableProcessor extends FinanceMaintenanceProcessor {
  run(name: string): Promise<void> {
    return this.handle({ name } as Job<unknown>);
  }
}

describe('FinanceMaintenanceProcessor', () => {
  it('runs the feed for its job name only', async () => {
    const calls: string[] = [];
    const processor = new TestableProcessor({
      execute: () => Promise.resolve(void calls.push('feed')),
    } as ProcessFinanceFeedUseCase);

    await processor.run(FINANCE_JOBS.ledgerFeed.jobName);
    await processor.run('unknown');

    expect(calls).toEqual(['feed']);
  });
});
