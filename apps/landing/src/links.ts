import type { Category, Product } from '@/catalog';

// Readable addresses for everything that has a page. A product or a store ends with the first
// characters of its id, so a renamed one keeps its links and two with the same name stay apart.
// Old addresses with the whole id keep working: the pages move them to the readable one.

type Named = { id: string; name: Product['name'] | null };

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const TAIL = /(?:^|-)([0-9a-f]{6})$/;

export const isId = (value: string) => UUID.test(value);

const words = (name: Named['name']) =>
  (name?.en ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-|-$/g, '');

export function slugOf(item: Named): string {
  if (!isId(item.id)) return item.id;
  return [words(item.name), item.id.slice(0, 6).toLowerCase()].filter(Boolean).join('-');
}

/** Whether an address could name a product or a store at all. */
export const canBeSlug = (value: string) => TAIL.test(value);

/** The item an address names; one renamed since is still found by the end of its id. */
export function findBySlug<T extends Named>(all: readonly T[], slug: string): T | undefined {
  const exact = all.find((item) => slugOf(item) === slug);
  if (exact) return exact;
  const tail = TAIL.exec(slug)?.[1];
  const same = tail ? all.filter((item) => item.id.toLowerCase().startsWith(tail)) : [];
  return same.length === 1 ? same[0] : undefined;
}

export const productPath = (product: Named) => `products/${slugOf(product)}/` as const;
export const storePath = (store: Named) => `stores/${slugOf(store)}/` as const;

const categorySlug = (c: Pick<Category, 'id' | 'name'>) => words(c.name) || c.id;

/** The category an address names: by its English name, or by its id. */
export const findCategory = <T extends Pick<Category, 'id' | 'name'>>(all: readonly T[], slug: string): T | undefined =>
  all.find((c) => categorySlug(c) === slug) ?? all.find((c) => c.id === slug);

/** A readable address such as `categories/lamb/`. A second category with the same name keeps its id. */
export function categoryPath(
  category: Pick<Category, 'id' | 'name'>,
  all: readonly Pick<Category, 'id' | 'name'>[] = [category],
): `categories/${string}/` {
  const slug = categorySlug(category);
  return `categories/${findCategory(all, slug)?.id === category.id ? slug : category.id}/`;
}
