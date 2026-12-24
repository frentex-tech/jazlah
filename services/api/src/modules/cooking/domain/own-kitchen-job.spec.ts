import { ErrorCode } from '@common/errors/error-code.enum';
import { InMemoryCookingJobs } from './fakes/in-memory-cooking-jobs.fake';
import { ownKitchenJob } from './own-kitchen-job';

describe('ownKitchenJob', () => {
  const jobs = new InMemoryCookingJobs();
  const mine = jobs.seed({
    status: 'assigned',
    kitchen: { id: 'k1', name: { ar: 'م', en: 'K' } },
  });

  it('answers the kitchen its own job', () => {
    expect(ownKitchenJob(mine, 'k1')).toBe(mine);
  });

  it.each([
    ['no job', null, 'k1'],
    ['another kitchen', mine, 'k2'],
    ['an unassigned job', { ...mine, status: 'unassigned' as const }, 'k1'],
  ])('is NOT_FOUND for %s', (_, job, kitchenId) => {
    expect(() => ownKitchenJob(job, kitchenId)).toThrow(
      expect.objectContaining({ code: ErrorCode.NOT_FOUND }) as Error,
    );
  });
});
