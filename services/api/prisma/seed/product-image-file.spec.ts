import { detectContentType } from '@common/files/detect-content-type';
import { SEED_PRODUCTS } from './data/products.constants';
import { productImageFile } from './product-image-file';
import { readSeedPhoto } from './read-seed-photo';
import { seedId } from './seed-id';

const OWNER = '00000000-0000-4000-8000-000000000001';

describe('productImageFile', () => {
  it('gives every image of every seeded product a JPEG design photo', () => {
    for (const product of SEED_PRODUCTS) {
      for (let position = 0; position < product.images; position += 1) {
        const file = productImageFile(product, position, OWNER);
        expect(file.contentType).toBe('image/jpeg');
        expect(detectContentType(file.bytes)).toBe('image/jpeg');
        expect(file.fileName).toBe(`${product.key}-${position + 1}.jpg`);
      }
    }
  });

  it('shows the cut the product is, not only its animal', () => {
    const cover = (key: string) => {
      const product = SEED_PRODUCTS.find((entry) => entry.key === key);
      if (!product) throw new Error(`No seeded product ${key}`);
      return productImageFile(product, 0, OWNER).bytes;
    };
    for (const [key, photo] of [
      ['platform-harri-whole', 'lamb-whole'],
      ['nokhba-sawakni-half', 'lamb-half'],
      ['wadi-naimi-quarter', 'lamb-leg'],
      ['platform-lamb-cubes', 'lamb-cubes'],
      ['nokhba-lamb-chops', 'lamb-chops'],
      ['nokhba-mixed-minced', 'mince'],
      ['wadi-camel-minced', 'mince'],
      ['wadi-camel-whole', 'camel'],
      ['wadi-veal-half', 'beef'],
    ] as const) {
      expect(cover(key)).toEqual(readSeedPhoto(`product-${photo}`));
    }
  });

  it('gives a product different images', () => {
    for (const product of SEED_PRODUCTS) {
      const files = Array.from({ length: product.images }, (_, position) =>
        productImageFile(product, position, OWNER).bytes.toString('base64'),
      );
      expect(new Set(files).size).toBe(files.length);
    }
  });

  it('keeps the media id of the product and position', () => {
    const product = SEED_PRODUCTS[0];
    expect(productImageFile(product, 1, OWNER).id).toBe(
      seedId(`media:product:${product.key}:1`),
    );
  });
});
