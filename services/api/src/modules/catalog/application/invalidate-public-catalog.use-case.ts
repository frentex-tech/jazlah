import { Inject, Injectable } from '@nestjs/common';
import {
  PUBLIC_CATALOG_CACHE,
  type PublicCatalogCache,
} from '../domain/ports/public-catalog-cache.port';

/**
 * Forgets every cached public catalog answer, for a write outside the catalog that changes
 * what it shows (the Eid al-Adha season hides or shows Adha products). Call it after the
 * write has committed. While Redis cannot answer, the cached answers expire with their TTL.
 */
@Injectable()
export class InvalidatePublicCatalogUseCase {
  constructor(
    @Inject(PUBLIC_CATALOG_CACHE) private readonly cache: PublicCatalogCache,
  ) {}

  execute(): Promise<void> {
    return this.cache.invalidate();
  }
}
