import { detectContentType } from '@common/files/detect-content-type';
import { PRODUCT_PHOTOS } from './data/product-photos.constants';
import { SEED_PRODUCTS } from './data/products.constants';
import { productImageFile } from './product-image-file';
import { readSeedPhoto } from './read-seed-photo';

const OWNER = '00000000-0000-4000-8000-000000000001';

describe('productImageFile', () => {
  it('gives every image of every seeded product a JPEG design photo', () => {
    for (const [index, product] of SEED_PRODUCTS.entries()) {
      for (let position = 0; position < product.images; position += 1) {
        const file = productImageFile(product, index, position, OWNER);
        expect(file.contentType).toBe('image/jpeg');
        expect(detectContentType(file.bytes)).toBe('image/jpeg');
        expect(file.fileName).toBe(`${product.key}-${position + 1}.jpg`);
      }
    }
  });

  it('takes photo (position + product index) of its group, sheep for the sheep breeds', () => {
    const product = { ...SEED_PRODUCTS[0], key: 'p', meatType: 'harri' };
    expect(productImageFile(product, 5, 2, OWNER).bytes).toEqual(
      readSeedPhoto('product-sheep-4'),
    );
    expect(productImageFile(product, 1, 0, OWNER).bytes).toEqual(
      readSeedPhoto('product-sheep-2'),
    );
    const mixed = { ...product, meatType: null };
    expect(productImageFile(mixed, 4, 0, OWNER).bytes).toEqual(
      readSeedPhoto('product-mixed-1'),
    );
  });

  it('keeps the media id of the product and position', () => {
    const product = SEED_PRODUCTS[0];
    expect(productImageFile(product, 0, 1, OWNER).id).toBe(
      productImageFile(product, 7, 1, OWNER).id,
    );
  });

  it('has a photo file for every group entry', () => {
    for (const photo of Object.values(PRODUCT_PHOTOS).flat()) {
      expect(detectContentType(readSeedPhoto(photo))).toBe('image/jpeg');
    }
  });
});
