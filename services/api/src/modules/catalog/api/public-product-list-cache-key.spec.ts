import { publicProductListCacheKey } from './public-product-list-cache-key';

describe('publicProductListCacheKey', () => {
  const key = (query: object) => publicProductListCacheKey(query);

  it('is null for a text search', () => {
    expect(key({ q: 'lamb', limit: 20 })).toBeNull();
  });

  it('is the same for the same query', () => {
    expect(key({ limit: 20, vendorId: 'v1' })).toBe(
      key({ vendorId: 'v1', limit: 20 }),
    );
  });

  it('differs with every field that changes the answer', () => {
    const queries = [
      { limit: 20 },
      { limit: 10 },
      { limit: 20, cursor: 'c' },
      { limit: 20, categoryId: 'a' },
      { limit: 20, vendorId: 'a' },
      { limit: 20, meatTypeId: 'a' },
      { limit: 20, minPriceHalalas: 100 },
      { limit: 20, maxPriceHalalas: 100 },
    ];

    expect(new Set(queries.map(key)).size).toBe(queries.length);
  });
});
