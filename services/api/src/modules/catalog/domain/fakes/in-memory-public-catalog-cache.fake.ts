import type {
  CachedValueSchema,
  PublicCatalogCache,
} from '../ports/public-catalog-cache.port';

/**
 * The cache in memory, storing JSON text as Redis does, so a test also proves that an
 * answer survives the round trip (a date comes back a date).
 */
export class InMemoryPublicCatalogCache implements PublicCatalogCache {
  private readonly entries = new Map<string, string>();
  /** How many times `invalidate` ran. */
  invalidations = 0;

  async remember<T>(
    key: string,
    schema: CachedValueSchema<T>,
    load: () => Promise<T>,
  ): Promise<T> {
    const text = this.entries.get(key);
    const parsed: unknown = text === undefined ? null : JSON.parse(text);
    const hit = schema.safeParse(parsed);
    if (hit.success) {
      return hit.data;
    }
    const value = await load();
    this.entries.set(key, JSON.stringify(value));
    return value;
  }

  invalidate(): Promise<void> {
    this.invalidations += 1;
    this.entries.clear();
    return Promise.resolve();
  }
}
