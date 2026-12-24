import type { Card } from '@/catalog';

export const SORTS = ['default', 'newest', 'price-asc', 'price-desc'] as const;
export type Sort = (typeof SORTS)[number];

const byPrice = (a: Card, b: Card) => (a.minPriceHalalas ?? Infinity) - (b.minPriceHalalas ?? Infinity);

/** The API lists products in one order only, so every product has to be here before sorting. */
export function sorted(items: Card[], sort: Sort) {
  if (sort === 'default') return items;
  if (sort === 'newest') return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const priced = items.filter((p) => p.minPriceHalalas !== null).sort(byPrice);
  if (sort === 'price-desc') priced.reverse();
  return [...priced, ...items.filter((p) => p.minPriceHalalas === null)];
}
