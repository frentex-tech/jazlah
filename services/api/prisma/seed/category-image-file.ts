import type { SeedCategory } from './data/seed-category.type';
import { readSeedPhoto } from './read-seed-photo';
import type { SeedFile } from './seed-file.type';
import { seedId } from './seed-id';

/**
 * The image of a seeded category: its design photo (`assets/category-<key>.jpg`), a
 * `catalog.category-image` upload (public bucket) owned by the admin development
 * account, as if that admin had uploaded it.
 */
export function categoryImageFile(
  category: SeedCategory,
  ownerId: string,
): SeedFile {
  return {
    id: seedId(`media:category:${category.key}`),
    purpose: 'catalog.category-image',
    contentType: 'image/jpeg',
    bytes: readSeedPhoto(`category-${category.key}`),
    ownerId,
    fileName: `${category.key}.jpg`,
  };
}
