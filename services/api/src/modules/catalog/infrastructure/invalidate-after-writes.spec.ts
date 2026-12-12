import { InMemoryPublicCatalogCache } from '../domain/fakes/in-memory-public-catalog-cache.fake';
import { invalidateAfterWrites } from './invalidate-after-writes';

class Repository {
  readonly label = 'products';
  private saved = 0;

  save(by: number): Promise<number> {
    this.saved += by;
    return Promise.resolve(this.saved);
  }

  find(): Promise<number> {
    return Promise.resolve(this.saved);
  }

  refuse(): Promise<never> {
    return Promise.reject(new Error('refused'));
  }
}

describe('invalidateAfterWrites', () => {
  let cache: InMemoryPublicCatalogCache;
  let repository: Repository;

  beforeEach(() => {
    cache = new InMemoryPublicCatalogCache();
    repository = invalidateAfterWrites(
      new Repository(),
      ['save', 'refuse'],
      cache,
    );
  });

  it('invalidates once a named write has succeeded, and keeps its answer', async () => {
    await expect(repository.save(2)).resolves.toBe(2);
    await expect(repository.save(3)).resolves.toBe(5);

    expect(cache.invalidations).toBe(2);
  });

  it('leaves reads and other members alone', async () => {
    await expect(repository.find()).resolves.toBe(0);

    expect(repository.label).toBe('products');
    expect(cache.invalidations).toBe(0);
  });

  it('does not invalidate for a write that failed', async () => {
    await expect(repository.refuse()).rejects.toThrow('refused');

    expect(cache.invalidations).toBe(0);
  });
});
