import { readSeedPhoto } from './read-seed-photo';
import type { SeedFile } from './seed-file.type';
import { seedId } from './seed-id';

/**
 * The logo or cover photo of the seeded vendor `vendorKey` (`jazla` for the platform
 * vendor): its design photo (`assets/vendor-<kind>-<key>.jpg`), a `vendor.<kind>`
 * upload (public bucket) owned by `ownerId`.
 */
export function vendorImageFile(
  kind: 'logo' | 'cover',
  vendorKey: string,
  ownerId: string,
): SeedFile {
  return {
    id: seedId(`media:vendor-${kind}:${vendorKey}`),
    purpose: `vendor.${kind}`,
    contentType: 'image/jpeg',
    bytes: readSeedPhoto(`vendor-${kind}-${vendorKey}`),
    ownerId,
    fileName: `${vendorKey}-${kind}.jpg`,
  };
}
