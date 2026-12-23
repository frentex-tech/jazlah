import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { PublicProductView } from '@modules/catalog';
import { DEFAULT_OCCASION_SETTINGS } from '../domain/default-occasion-settings.constants';
import { InMemoryOccasionSettings } from '../domain/fakes/in-memory-occasion-settings.fake';
import { ListOccasionProductsUseCase } from './list-occasion-products.use-case';

function setUp(visible: Record<string, unknown>, failure?: Error) {
  const settings = new InMemoryOccasionSettings({
    ...DEFAULT_OCCASION_SETTINGS,
    productIds: ['p-2', 'p-1', 'p-hidden'],
  });
  const products = {
    execute: (id: string): Promise<PublicProductView> => {
      if (failure !== undefined) return Promise.reject(failure);
      const view = visible[id];
      return view === undefined
        ? Promise.reject(new AppError(ErrorCode.NOT_FOUND))
        : Promise.resolve(view as PublicProductView);
    },
  };
  return new ListOccasionProductsUseCase(settings, products);
}

describe('ListOccasionProductsUseCase', () => {
  it('answers the offered products in the settings’ order, leaving out the hidden', async () => {
    const useCase = setUp({ 'p-1': { id: 1 }, 'p-2': { id: 2 } });
    await expect(useCase.execute()).resolves.toEqual([{ id: 2 }, { id: 1 }]);
  });

  it('passes on a failure other than a hidden product', async () => {
    const useCase = setUp({}, new AppError(ErrorCode.SERVICE_UNAVAILABLE));
    await expect(useCase.execute()).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
  });
});
