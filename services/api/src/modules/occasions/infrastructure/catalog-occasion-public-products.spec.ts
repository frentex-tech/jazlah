import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { PublicProductView } from '@modules/catalog';
import { CatalogOccasionPublicProducts } from './catalog-occasion-public-products';

function products(answer: () => Promise<PublicProductView>) {
  return new CatalogOccasionPublicProducts({ execute: answer });
}

it('answers the public product', async () => {
  const view = { id: 'p-1' } as unknown as PublicProductView;
  await expect(
    products(() => Promise.resolve(view)).visible('p-1'),
  ).resolves.toBe(view);
});

it('answers null for a product the public can’t see (NOT_FOUND)', async () => {
  await expect(
    products(() => Promise.reject(new AppError(ErrorCode.NOT_FOUND))).visible(
      'p-1',
    ),
  ).resolves.toBeNull();
});

it('passes on any other failure', async () => {
  await expect(
    products(() =>
      Promise.reject(new AppError(ErrorCode.SERVICE_UNAVAILABLE)),
    ).visible('p-1'),
  ).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
});
