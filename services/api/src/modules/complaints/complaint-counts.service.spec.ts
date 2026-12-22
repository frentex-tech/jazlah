import type { DbContext } from '@infra/database/db-context';
import { ComplaintCountsService } from './complaint-counts.service';

describe('ComplaintCountsService', () => {
  it('counts every store’s pending complaints', async () => {
    const asked: unknown[] = [];
    const client = {
      complaint: {
        count: (args: unknown) => {
          asked.push(args);
          return Promise.resolve(4);
        },
      },
    };
    const service = new ComplaintCountsService({
      client,
    } as unknown as DbContext);

    await expect(service.countOpen()).resolves.toBe(4);
    expect(asked).toEqual([{ where: { status: 'pending' } }]);
  });
});
