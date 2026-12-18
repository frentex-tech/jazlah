import type { Job } from 'bullmq';
import { LoyaltyMaintenanceProcessor } from './loyalty-maintenance.processor';
import { LOYALTY_JOBS } from './loyalty-jobs.constants';
import type { ExpirePointsUseCase } from './application/expire-points.use-case';
import type { ProcessOrderPointsFeedUseCase } from './application/process-order-points-feed.use-case';

class TestableProcessor extends LoyaltyMaintenanceProcessor {
  run(name: string): Promise<void> {
    return this.handle({ name } as Job<unknown>);
  }
}

describe('LoyaltyMaintenanceProcessor', () => {
  it('runs the use case of each job name', async () => {
    const calls: string[] = [];
    const processor = new TestableProcessor(
      {
        execute: () => Promise.resolve(void calls.push('feed')),
      } as ProcessOrderPointsFeedUseCase,
      {
        execute: () => Promise.resolve(void calls.push('expire')),
      } as ExpirePointsUseCase,
    );
    await processor.run(LOYALTY_JOBS.orderPoints.jobName);
    await processor.run(LOYALTY_JOBS.expiry.jobName);
    await processor.run('unknown');
    expect(calls).toEqual(['feed', 'expire']);
  });
});
