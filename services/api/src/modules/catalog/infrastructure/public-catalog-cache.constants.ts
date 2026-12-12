/**
 * The public catalog cache (RedisPublicCatalogCache). Its keys, under REDIS_KEY_PREFIX:
 * `<prefix>:catalog:public:version` (a counter every catalog change increments) and
 * `<prefix>:catalog:public:<version>:<key>` (one answer read for that version).
 */
export const PUBLIC_CATALOG_CACHE_SETTINGS = {
  keySegment: 'catalog:public',
  /**
   * How long an answer lives: the bound on staleness for what no invalidation covers (a
   * vendor's name or suspension, a lost invalidation while Redis was down).
   */
  ttlMs: 30_000,
  /** How long one Redis call may take before the database answers instead. */
  timeoutMs: 500,
} as const;
