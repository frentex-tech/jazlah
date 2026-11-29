import { PRODUCT_PHOTOS } from './data/product-photos.constants';
import type { SeedProduct } from './data/seed-product.type';
import { readSeedPhoto } from './read-seed-photo';
import type { SeedFile } from './seed-file.type';
import { seedId } from './seed-id';

/**
 * The file of image `position` of the seeded product at `productIndex`: a design photo
 * of its meat type's group, number (position + productIndex) of the group (repeating),
 * so a product's images differ and neighbouring products start on different photos; a
 * `catalog.product-image` upload (public bucket) owned by the vendor's user.
 */
export function productImageFile(
  product: SeedProduct,
  productIndex: number,
  position: number,
  ownerId: string,
): SeedFile {
  const photos = PRODUCT_PHOTOS[product.meatType ?? 'mixed'] ?? [];
  const photo = photos[(position + productIndex) % photos.length];
  if (photo === undefined) {
    throw new Error(`No photos for the meat type of ${product.key}`);
  }
  return {
    id: seedId(`media:product:${product.key}:${position}`),
    purpose: 'catalog.product-image',
    contentType: 'image/jpeg',
    bytes: readSeedPhoto(photo),
    ownerId,
    fileName: `${product.key}-${position + 1}.jpg`,
  };
}
