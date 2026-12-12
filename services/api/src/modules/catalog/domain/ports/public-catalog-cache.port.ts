/** Injection token of the PublicCatalogCache port. */
export const PUBLIC_CATALOG_CACHE = Symbol('PUBLIC_CATALOG_CACHE');

/** Checks a value read back from the cache: what it parses is trusted, nothing else. */
export interface CachedValueSchema<T> {
  safeParse(
    value: unknown,
  ): { success: true; data: T } | { success: false; data?: undefined };
}

/**
 * A short-lived cache of the public catalog's answers (the product list and a product's
 * page), shared by every process of the API.
 *
 * Only for what anyone may read without signing in: an answer is cached under a key made
 * of the request alone, so nothing that depends on who asks may ever go through it.
 * Prices and availability at checkout never read it: the cart quotes from the database.
 */
export interface PublicCatalogCache {
  /**
   * The cached answer under `key`, or `load()`'s, which is then cached. A cached value
   * `schema` refuses is loaded again. When the cache cannot answer, `load()` answers:
   * the cache only saves reads. An error from `load` is thrown, never cached.
   */
  remember<T>(
    key: string,
    schema: CachedValueSchema<T>,
    load: () => Promise<T>,
  ): Promise<T>;

  /** After a committed change to anything the public catalog shows: forgets every answer. */
  invalidate(): Promise<void>;
}
