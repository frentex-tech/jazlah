import { InMemoryPublicCatalogCache } from '../domain/fakes/in-memory-public-catalog-cache.fake';
import { InvalidatePublicCatalogUseCase } from './invalidate-public-catalog.use-case';

describe('InvalidatePublicCatalogUseCase', () => {
  it('forgets every cached answer', async () => {
    const cache = new InMemoryPublicCatalogCache();
    await cache.remember(
      'products',
      { safeParse: (value) => ({ success: true, data: value }) },
      () => Promise.resolve('cached'),
    );
    await new InvalidatePublicCatalogUseCase(cache).execute();
    expect(cache.invalidations).toBe(1);
    expect(
      await cache.remember(
        'products',
        { safeParse: () => ({ success: false }) },
        () => Promise.resolve('loaded'),
      ),
    ).toBe('loaded');
  });
});
