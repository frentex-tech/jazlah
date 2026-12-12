import { z } from 'zod';
import { RedisPublicCatalogCache } from './redis-public-catalog-cache';

/** The Redis commands the cache uses, on a map two caches can share. */
class RedisDouble {
  status = 'ready';
  failure: Error | null = null;
  readonly values = new Map<string, string>();

  get(key: string): Promise<string | null> {
    return this.answer(() => this.values.get(key) ?? null);
  }

  set(key: string, value: string): Promise<'OK'> {
    return this.answer(() => {
      this.values.set(key, value);
      return 'OK' as const;
    });
  }

  incr(key: string): Promise<number> {
    return this.answer(() => {
      const next = Number(this.values.get(key) ?? '0') + 1;
      this.values.set(key, String(next));
      return next;
    });
  }

  private answer<T>(work: () => T): Promise<T> {
    return this.failure === null
      ? Promise.resolve(work())
      : Promise.reject(this.failure);
  }
}

const schema = z.object({ name: z.string(), at: z.coerce.date() });
type Value = z.infer<typeof schema>;

describe('RedisPublicCatalogCache', () => {
  let redis: RedisDouble;
  let cache: RedisPublicCatalogCache;
  let loads: number;

  const cacheOn = (shared: RedisDouble) =>
    new RedisPublicCatalogCache(shared as never, { keyPrefix: 'jazla-test' });

  const load = (name: string) => (): Promise<Value> => {
    loads += 1;
    return Promise.resolve({ name, at: new Date('2026-12-12T09:00:00.000Z') });
  };

  beforeEach(() => {
    redis = new RedisDouble();
    cache = cacheOn(redis);
    loads = 0;
  });

  it('loads once, then answers from Redis with the same value', async () => {
    const first = await cache.remember('product:1', schema, load('first'));
    const second = await cache.remember('product:1', schema, load('second'));

    expect(second).toEqual(first);
    expect(second.at).toBeInstanceOf(Date);
    expect(loads).toBe(1);
  });

  it('keeps each key apart', async () => {
    await cache.remember('product:1', schema, load('one'));
    const other = await cache.remember('product:2', schema, load('two'));

    expect(other.name).toBe('two');
  });

  it('loads again after an invalidation', async () => {
    await cache.remember('product:1', schema, load('before'));
    await cache.invalidate();

    const after = await cache.remember('product:1', schema, load('after'));
    expect(after.name).toBe('after');
  });

  it('is one cache for every process on the same Redis', async () => {
    const other = cacheOn(redis);
    await cache.remember('product:1', schema, load('before'));
    expect((await other.remember('product:1', schema, load('x'))).name).toBe(
      'before',
    );

    await other.invalidate();

    expect(
      (await cache.remember('product:1', schema, load('after'))).name,
    ).toBe('after');
    expect((await other.remember('product:1', schema, load('y'))).name).toBe(
      'after',
    );
  });

  it('never serves an answer loaded before a change that committed meanwhile', async () => {
    const stale = await cache.remember('product:1', schema, async () => {
      // The change commits while this reader still holds the old row.
      await cache.invalidate();
      return load('stale')();
    });
    expect(stale.name).toBe('stale');

    const next = await cache.remember('product:1', schema, load('fresh'));
    expect(next.name).toBe('fresh');
  });

  it('answers from the database while Redis is not connected or fails', async () => {
    redis.status = 'reconnecting';
    expect((await cache.remember('k', schema, load('a'))).name).toBe('a');
    await expect(cache.invalidate()).resolves.toBeUndefined();

    redis.status = 'ready';
    redis.failure = new Error('READONLY');
    expect((await cache.remember('k', schema, load('b'))).name).toBe('b');
    await expect(cache.invalidate()).resolves.toBeUndefined();
    expect(redis.values.size).toBe(0);
  });

  it('reloads an entry the schema refuses', async () => {
    await cache.remember('k', schema, load('good'));
    for (const key of redis.values.keys()) {
      redis.values.set(key, JSON.stringify({ name: 7 }));
    }

    expect((await cache.remember('k', schema, load('again'))).name).toBe(
      'again',
    );
  });

  it('caches nothing when the load fails', async () => {
    await expect(
      cache.remember('k', schema, () => Promise.reject(new Error('gone'))),
    ).rejects.toThrow('gone');

    expect(redis.values.size).toBe(0);
    expect((await cache.remember('k', schema, load('later'))).name).toBe(
      'later',
    );
  });
});
