import { detectContentType } from '@common/files/detect-content-type';
import { SEED_CATEGORIES } from './data/categories.constants';
import { categoryImageFile } from './category-image-file';
import { readSeedPhoto } from './read-seed-photo';

describe('categoryImageFile', () => {
  it.each(SEED_CATEGORIES.map((category) => [category.key, category] as const))(
    '%s gets its own JPEG design photo',
    (key, category) => {
      const file = categoryImageFile(category, 'admin');
      expect(file.contentType).toBe('image/jpeg');
      expect(detectContentType(file.bytes)).toBe('image/jpeg');
      expect(file.bytes).toEqual(readSeedPhoto(`category-${key}`));
      expect(file.fileName).toBe(`${key}.jpg`);
    },
  );
});
