import { ErrorCode } from '@common/errors/error-code.enum';
import { buildCookingKit } from './cooking-test-kit.fake';
import { RequestKitchenJobCourierUseCase } from './request-kitchen-job-courier.use-case';

const k1 = { id: 'k1', name: { ar: 'م', en: 'K' } };

function setUp() {
  const kit = buildCookingKit();
  kit.jobs.seed({
    id: 'job-1',
    orderId: 'order-1',
    status: 'ready',
    kitchen: k1,
  });
  const asked: string[] = [];
  const useCase = new RequestKitchenJobCourierUseCase(
    kit.transactions,
    kit.jobs,
    {
      execute: (orderId: string, actor: { type: string; id: string }) => {
        asked.push(`${orderId} by ${actor.type} ${actor.id}`);
        return Promise.resolve(null as never);
      },
    },
    {
      execute: (orderId: string) => {
        asked.push(`redispatch ${orderId}`);
        return Promise.resolve();
      },
    },
    kit.present,
  );
  return { ...kit, asked, useCase };
}

describe('RequestKitchenJobCourierUseCase', () => {
  it('asks again for the order’s courier as the kitchen and re-runs the shipment dispatch, the job unchanged', async () => {
    const { useCase, asked } = setUp();

    const view = await useCase.execute('k1', 'user-1', 'job-1');

    expect(view.status).toBe('ready');
    expect(asked).toEqual(['order-1 by kitchen user-1', 'redispatch order-1']);
  });

  it('is NOT_FOUND for another kitchen’s job', async () => {
    const { useCase, asked } = setUp();
    await expect(useCase.execute('k2', 'u', 'job-1')).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
    expect(asked).toEqual([]);
  });

  it('refuses a job that is not ready', async () => {
    const { useCase, jobs, asked } = setUp();
    jobs.seed({ id: 'job-2', status: 'cooking', kitchen: k1 });
    await expect(useCase.execute('k1', 'u', 'job-2')).rejects.toMatchObject({
      code: ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED,
      details: { status: 'cooking', action: 'request-courier' },
    });
    expect(asked).toEqual([]);
  });
});
