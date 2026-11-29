const photos = (group: string, count: number): readonly string[] =>
  Array.from({ length: count }, (_, n) => `product-${group}-${n + 1}`);

const SHEEP = photos('sheep', 4);

/**
 * The design photos of the product images (assets/), by meat type key (`mixed` for a
 * product with none): the three sheep breeds share the sheep photos.
 */
export const PRODUCT_PHOTOS: Readonly<Record<string, readonly string[]>> = {
  naimi: SHEEP,
  harri: SHEEP,
  sawakni: SHEEP,
  'local-goat': photos('local-goat', 3),
  camel: photos('camel', 3),
  veal: photos('veal', 4),
  mixed: photos('mixed', 4),
};
