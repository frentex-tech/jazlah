import { detectContentType } from '@common/files/detect-content-type';
import { SEED_PARTNER_VENDORS } from './data/partner-vendors.constants';
import { readSeedPhoto } from './read-seed-photo';
import { vendorImageFile } from './vendor-image-file';

describe('vendorImageFile', () => {
  const keys = [...SEED_PARTNER_VENDORS.map((vendor) => vendor.key), 'jazla'];

  it.each(keys)('%s gets its JPEG design logo and cover', (key) => {
    for (const kind of ['logo', 'cover'] as const) {
      const file = vendorImageFile(kind, key, 'owner');
      expect(file.purpose).toBe(`vendor.${kind}`);
      expect(file.contentType).toBe('image/jpeg');
      expect(detectContentType(file.bytes)).toBe('image/jpeg');
      expect(file.bytes).toEqual(readSeedPhoto(`vendor-${kind}-${key}`));
    }
  });
});
