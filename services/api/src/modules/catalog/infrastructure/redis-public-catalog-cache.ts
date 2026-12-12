import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Redis } from 'ioredis';
import { withTimeout } from '@common/async/with-timeout';
import { redisConfig } from '@config/redis.config';
import type { RedisConfig } from '@config/redis-config.type';
import { RedisService } from '@infra/redis/redis.service';
import type {
  CachedValueSchema,
  PublicCatalogCache,
} from '../domain/ports/public-catalog-cache.port';
import { PUBLIC_CATALOG_CACHE_SETTINGS } from './public-catalog-cache.constants';

/**
 * The public catalog cache in Redis, built as the coverage zones cache is
 * (`ActiveCoverageZonesCache`): versioned rather than deleted. A change increments the
 * version after its commit, and an answer is written under the version read before it
 * was loaded. A reader that loaded the old answer while a change committed writes it
 * under a version nobody reads any more, so it can never hide the change. Every process
 * reads the same version, so a change made through one is seen by all at once.
 *
 * A cache, not the truth: while the client is not connected, or Redis errors or takes
 * longer than the timeout, the caller's `load` answers; a failed write or invalidation
 * leaves at most `ttlMs` of staleness. A warning is logged once per outage.
 */
@Injectable()
export class RedisPublicCatalogCache implements PublicCatalogCache {
  private readonly logger = new Logger(RedisPublicCatalogCache.name);
  private failing = false;

  constructor(
    @Inject(RedisService)
    private readonly redis: Pick<Redis, 'status' | 'get' | 'set' | 'incr'>,
    @Inject(redisConfig.KEY)
    private readonly config: Pick<RedisConfig, 'keyPrefix'>,
  ) {}

  async remember<T>(
    key: string,
    schema: CachedValueSchema<T>,
    load: () => Promise<T>,
  ): Promise<T> {
    const cached = await this.attempt(async () => {
      const version = (await this.redis.get(this.versionKey())) ?? '0';
      const text = await this.redis.get(this.entryKey(version, key));
      const parsed: unknown = text === null ? null : JSON.parse(text);
      return { version, hit: schema.safeParse(parsed) };
    });
    if (cached === null) {
      return load();
    }
    if (cached.hit.success) {
      return cached.hit.data;
    }
    const value = await load();
    await this.attempt(() =>
      this.redis.set(
        this.entryKey(cached.version, key),
        JSON.stringify(value),
        'PX',
        PUBLIC_CATALOG_CACHE_SETTINGS.ttlMs,
      ),
    );
    return value;
  }

  async invalidate(): Promise<void> {
    await this.attempt(() => this.redis.incr(this.versionKey()));
  }

  /** Runs one cache operation, or answers null when Redis cannot. */
  private async attempt<T>(work: () => Promise<T>): Promise<T | null> {
    if (this.redis.status !== 'ready') {
      return null;
    }
    try {
      const result = await withTimeout(
        work(),
        PUBLIC_CATALOG_CACHE_SETTINGS.timeoutMs,
      );
      if (this.failing) {
        this.failing = false;
        this.logger.log('Public catalog cache available again');
      }
      return result;
    } catch (error) {
      if (!this.failing) {
        this.failing = true;
        this.logger.warn(
          { err: error },
          'Public catalog cache unavailable: the public catalog reads the database until Redis answers again',
        );
      }
      return null;
    }
  }

  private versionKey(): string {
    return `${this.config.keyPrefix}:${PUBLIC_CATALOG_CACHE_SETTINGS.keySegment}:version`;
  }

  private entryKey(version: string, key: string): string {
    return `${this.config.keyPrefix}:${PUBLIC_CATALOG_CACHE_SETTINGS.keySegment}:${version}:${key}`;
  }
}
