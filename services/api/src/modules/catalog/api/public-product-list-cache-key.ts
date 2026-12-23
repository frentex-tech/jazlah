import { createHash } from 'node:crypto';
import type { ListPublicProductsQueryDto } from './dto/list-public-products-query.dto';

/**
 * The cache key of one page of the public product list: every query field that changes
 * the answer, hashed (a cursor is long). Null for a text search: its answers are as many
 * as the texts people type, so they are not cached.
 */
export function publicProductListCacheKey(
  query: ListPublicProductsQueryDto,
): string | null {
  if (query.q !== undefined) {
    return null;
  }
  const fields = [
    query.cursor,
    query.limit,
    query.categoryId,
    query.vendorId,
    query.meatTypeId,
    query.minPriceHalalas,
    query.maxPriceHalalas,
    query.orderType,
    query.dishId,
  ].map((value) => value ?? null);
  const hash = createHash('sha256').update(JSON.stringify(fields));
  return `products:${hash.digest('base64url')}`;
}
