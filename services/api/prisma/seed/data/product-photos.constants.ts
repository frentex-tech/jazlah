import type { SeedProduct } from './seed-product.type';

const LAMB_WHOLE = ['lamb-whole', 'lamb-half-close', 'lamb-leg-close'];
const LAMB_HALF = ['lamb-half', 'lamb-half-close'];
const LAMB_LEG = ['lamb-leg', 'lamb-leg-close'];
const LAMB_CUBES = ['lamb-cubes', 'lamb-cubes-close'];
const CAMEL = ['camel', 'camel-close'];
const BEEF = ['beef'];
const MINCE = ['mince'];

/** What a sheep or goat product of each category shows; every other category is cut meat. */
const LAMB_BY_CATEGORY: Readonly<Record<string, readonly string[]>> = {
  'whole-carcasses': LAMB_WHOLE,
  'half-carcasses': LAMB_HALF,
  'quarter-carcasses': LAMB_LEG,
};

/** The products whose cut has a photo of its own. */
const BY_PRODUCT: Readonly<Record<string, readonly string[]>> = {
  'nokhba-lamb-chops': ['lamb-chops', 'lamb-chops-close'],
  'nokhba-lamb-leg': LAMB_LEG,
  'nokhba-liver-rejected': ['offal'],
  'wadi-lamb-shoulder': LAMB_LEG,
  'najd-lamb-shanks': LAMB_LEG,
};

/**
 * The photos of a seeded product, its cover first: names in `assets/` without their
 * `product-` prefix. They show the product's own cut, not only its animal.
 */
export function productPhotos(
  product: Pick<SeedProduct, 'key' | 'category' | 'meatType'>,
): readonly string[] {
  const own = BY_PRODUCT[product.key];
  if (own) return own;
  if (product.category === 'minced') return MINCE;
  if (product.meatType === 'camel') return CAMEL;
  if (product.meatType === 'veal') return BEEF;
  return LAMB_BY_CATEGORY[product.category] ?? LAMB_CUBES;
}
