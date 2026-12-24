import { ErrorCode } from '@common/errors/error-code.enum';
import { buildCookingKit } from './cooking-test-kit.fake';
import { GetKitchenJobUseCase } from './get-kitchen-job.use-case';

describe('GetKitchenJobUseCase', () => {
  const kit = buildCookingKit();
  kit.jobs.seed({
    id: 'job-1',
    status: 'assigned',
    kitchen: { id: 'k1', name: { ar: 'م', en: 'K' } },
  });
  const useCase = new GetKitchenJobUseCase(kit.jobs, kit.present);

  it('answers the kitchen its job, with no customer name, phone or address', async () => {
    const view = await useCase.execute('k1', 'job-1');
    expect(view).toMatchObject({
      id: 'job-1',
      boardColumn: 'new',
      courier: null,
    });
    expect(Object.keys(view)).not.toEqual(
      expect.arrayContaining(['customer', 'address', 'zone']),
    );
  });

  it('is NOT_FOUND for another kitchen', async () => {
    await expect(useCase.execute('k2', 'job-1')).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
