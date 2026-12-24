import { productPhotos } from './data/product-photos.constants';
import type { SeedProduct } from './data/seed-product.type';
import { readSeedPhoto } from './read-seed-photo';
import type { SeedFile } from './seed-file.type';
import { seedId } from './seed-id';

/**
 * The file of image `position` of a seeded product: that photo of its cut
 * (productPhotos), a `catalog.product-image` upload (public bucket) owned by the
 * vendor's user.
 */
export function productImageFile(
  product: SeedProduct,
  position: number,
  ownerId: string,
): SeedFile {
  const photo = productPhotos(product)[position];
  if (photo === undefined) {
    throw new Error(`No photo ${position + 1} for ${product.key}`);
  }
  return {
    id: seedId(`media:product:${product.key}:${position}`),
    purpose: 'catalog.product-image',
    contentType: 'image/jpeg',
    bytes: readSeedPhoto(`product-${photo}`),
    ownerId,
    fileName: `${product.key}-${position + 1}.jpg`,
  };
}
