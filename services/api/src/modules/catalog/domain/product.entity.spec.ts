import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { Product } from './product.entity';
import type { ProductContent } from './product-content.type';
import type { ProductContentInput } from './product-content-input.type';
import type { ProductDetails } from './product-details.type';

const CUT = '00000000-0000-4000-8000-0000000000c1';
const OTHER_CUT = '00000000-0000-4000-8000-0000000000c2';
const SIZE = '00000000-0000-4000-8000-0000000000a1';

const CONTENT: ProductContent = {
  name: { ar: 'نعيمي', en: 'Naimi lamb' },
  description: { ar: null, en: null },
  categoryId: '00000000-0000-4000-8000-0000000000b1',
  meatTypeId: null,
  imageMediaIds: ['00000000-0000-4000-8000-0000000000d1'],
  sizes: [
    { id: null, approxWeightGrams: 8_000, price: Money.of(95_000), tag: null },
  ],
  cuttings: [{ cuttingStyleId: CUT, extraPrice: Money.zero() }],
  packagings: [
    { packaging: 'trays', extraPrice: Money.zero() },
    { packaging: 'vacuum', extraPrice: Money.of(500) },
  ],
  exclusionItemIds: [],
  orderType: 'ready_meat',
  dishId: null,
};

const LIVE: ProductDetails = {
  id: '00000000-0000-4000-8000-0000000000e1',
  vendorId: '00000000-0000-4000-8000-0000000000f1',
  status: 'published',
  isAvailable: true,
  fulfilment: 'both',
  name: CONTENT.name,
  description: CONTENT.description,
  category: { id: CONTENT.categoryId, name: { ar: 'ذبائح', en: 'Whole' } },
  meatType: null,
  imageMediaIds: CONTENT.imageMediaIds,
  sizes: [
    {
      id: SIZE,
      approxWeightGrams: 8_000,
      price: Money.of(95_000),
      tag: { ar: 'يجزئ العقيقة', en: 'Enough for an aqiqah' },
      isAvailable: true,
    },
  ],
  cuttings: [
    {
      cuttingStyleId: CUT,
      name: { ar: 'ثلاجة', en: 'Fridge cut' },
      extraPrice: Money.of(1_500),
    },
  ],
  packagings: [{ packaging: 'trays', extraPrice: Money.of(300) }],
  exclusions: [],
  orderType: 'ready_meat',
  dishId: null,
  dish: null,
  cookOptions: [],
  minPrice: Money.of(95_000),
  rejectionReason: null,
  submittedAt: null,
  reviewedAt: null,
  publishedAt: null,
  createdAt: new Date('2026-11-16T09:00:00.000Z'),
  updatedAt: new Date('2026-11-16T09:00:00.000Z'),
};

const errorOf = (work: () => void): unknown => {
  try {
    work();
    return null;
  } catch (error) {
    return error;
  }
};

describe('Product', () => {
  describe('assertSubmittable', () => {
    it('accepts a size and an image, whatever the cutting and packaging rules', () => {
      // The rules constrain the customer's choice (the line price), never the product.
      expect(errorOf(() => Product.assertSubmittable(CONTENT))).toBeNull();
    });

    it('refuses no size and no image, both reasons at once', () => {
      expect(
        errorOf(() =>
          Product.assertSubmittable({
            ...CONTENT,
            sizes: [],
            imageMediaIds: [],
          }),
        ),
      ).toMatchObject({
        code: ErrorCode.PRODUCT_NOT_SUBMITTABLE,
        details: { reasons: ['NO_SIZE', 'NO_IMAGE'] },
      });
    });
  });

  describe('assertSizeAvailabilityChanges', () => {
    it("accepts the product's sizes, each once", () => {
      expect(
        errorOf(() =>
          Product.assertSizeAvailabilityChanges(
            [{ sizeId: SIZE, isAvailable: false }],
            LIVE,
          ),
        ),
      ).toBeNull();
    });

    it('refuses a size of another product and a size named twice', () => {
      expect(
        errorOf(() =>
          Product.assertSizeAvailabilityChanges(
            [
              { sizeId: CUT, isAvailable: false },
              { sizeId: SIZE, isAvailable: false },
              { sizeId: SIZE, isAvailable: true },
            ],
            LIVE,
          ),
        ),
      ).toMatchObject({
        code: ErrorCode.VALIDATION_FAILED,
        details: [
          { field: 'sizes.0.sizeId', constraints: ['isSizeOfProduct'] },
          { field: 'sizes.2.sizeId', constraints: ['isNotRepeated'] },
        ],
      });
    });
  });

  describe('assertOwnSizes', () => {
    it("accepts new sizes and the product's own, refuses another size id", () => {
      const own = { ...CONTENT.sizes[0], id: SIZE };
      const foreign = { ...CONTENT.sizes[0], id: CUT };

      expect(
        errorOf(() =>
          Product.assertOwnSizes(
            { ...CONTENT, sizes: [...CONTENT.sizes, own] },
            LIVE,
          ),
        ),
      ).toBeNull();
      expect(
        errorOf(() =>
          Product.assertOwnSizes({ ...CONTENT, sizes: [own, foreign] }, LIVE),
        ),
      ).toMatchObject({
        code: ErrorCode.VALIDATION_FAILED,
        details: [{ field: 'sizes.1.id', constraints: ['isSizeOfProduct'] }],
      });
      expect(
        errorOf(() =>
          Product.assertOwnSizes({ ...CONTENT, sizes: [own] }, null),
        ),
      ).toMatchObject({ details: [{ field: 'sizes.0.id' }] });
    });
  });

  describe('assertNoRepeats', () => {
    it('accepts distinct ids and several new sizes', () => {
      const newSize = CONTENT.sizes[0];
      expect(
        errorOf(() =>
          Product.assertNoRepeats({
            ...CONTENT,
            sizes: [{ ...newSize, id: SIZE }, newSize, newSize],
            cuttings: [
              { cuttingStyleId: CUT, extraPrice: Money.zero() },
              { cuttingStyleId: OTHER_CUT, extraPrice: Money.zero() },
            ],
          }),
        ),
      ).toBeNull();
    });

    it('refuses a size id, a cutting style or a packaging named twice, on each repeat', () => {
      const own = { ...CONTENT.sizes[0], id: SIZE };
      expect(
        errorOf(() =>
          Product.assertNoRepeats({
            ...CONTENT,
            sizes: [own, { ...own, price: Money.of(1) }],
            cuttings: [
              { cuttingStyleId: CUT, extraPrice: Money.zero() },
              { cuttingStyleId: OTHER_CUT, extraPrice: Money.zero() },
              { cuttingStyleId: CUT, extraPrice: Money.of(1) },
            ],
            packagings: [
              { packaging: 'trays', extraPrice: Money.zero() },
              { packaging: 'trays', extraPrice: Money.of(1) },
            ],
          }),
        ),
      ).toMatchObject({
        code: ErrorCode.VALIDATION_FAILED,
        details: [
          { field: 'sizes.1.id', constraints: ['isNotRepeated'] },
          {
            field: 'cuttings.2.cuttingStyleId',
            constraints: ['isNotRepeated'],
          },
          { field: 'packagings.1.packaging', constraints: ['isNotRepeated'] },
        ],
      });
    });
  });

  describe('assertNoRepeatedPriceChanges', () => {
    it('accepts each size and cutting style once', () => {
      expect(
        errorOf(() =>
          Product.assertNoRepeatedPriceChanges({
            sizes: [{ sizeId: SIZE, price: Money.of(1) }],
            cuttings: [
              { cuttingStyleId: CUT, extraPrice: Money.zero() },
              { cuttingStyleId: OTHER_CUT, extraPrice: Money.zero() },
            ],
            packagings: [
              { packaging: 'trays', extraPrice: Money.zero() },
              { packaging: 'vacuum', extraPrice: Money.of(500) },
            ],
          }),
        ),
      ).toBeNull();
    });

    it('refuses a size, a cutting style or a packaging named twice, on each repeat', () => {
      expect(
        errorOf(() =>
          Product.assertNoRepeatedPriceChanges({
            sizes: [
              { sizeId: SIZE, price: Money.of(1) },
              { sizeId: SIZE, price: Money.of(2) },
            ],
            cuttings: [
              { cuttingStyleId: CUT, extraPrice: Money.zero() },
              { cuttingStyleId: CUT, extraPrice: Money.of(1) },
            ],
            packagings: [
              { packaging: 'bags', extraPrice: Money.zero() },
              { packaging: 'bags', extraPrice: Money.of(1) },
            ],
          }),
        ),
      ).toMatchObject({
        code: ErrorCode.VALIDATION_FAILED,
        details: [
          { field: 'sizes.1.sizeId', constraints: ['isNotRepeated'] },
          {
            field: 'cuttings.1.cuttingStyleId',
            constraints: ['isNotRepeated'],
          },
          { field: 'packagings.1.packaging', constraints: ['isNotRepeated'] },
        ],
      });
    });
  });

  describe('editing a published product', () => {
    it('accepts a content edit that keeps the live prices and adds a priced size', () => {
      const content: ProductContent = {
        ...Product.contentOf(LIVE),
        name: { ar: 'نعيمي بلدي', en: 'Local Naimi' },
        sizes: [
          ...Product.contentOf(LIVE).sizes,
          {
            id: null,
            approxWeightGrams: 12_000,
            price: Money.of(130_000),
            tag: null,
          },
        ],
      };

      expect(
        errorOf(() => Product.assertKeepsLivePrices(content, LIVE)),
      ).toBeNull();
    });

    it('accepts a new packaging at any price beside a kept one', () => {
      const content: ProductContent = {
        ...Product.contentOf(LIVE),
        packagings: [
          { packaging: 'trays', extraPrice: Money.of(300) },
          { packaging: 'vacuum', extraPrice: Money.of(900) },
        ],
      };

      expect(
        errorOf(() => Product.assertKeepsLivePrices(content, LIVE)),
      ).toBeNull();
    });

    it('refuses a changed price of an existing size, cutting style or packaging', () => {
      const live = Product.contentOf(LIVE);
      const content: ProductContent = {
        ...live,
        sizes: [{ ...live.sizes[0], price: Money.of(90_000) }],
        cuttings: [{ cuttingStyleId: CUT, extraPrice: Money.zero() }],
        packagings: [{ packaging: 'trays', extraPrice: Money.of(301) }],
      };

      expect(
        errorOf(() => Product.assertKeepsLivePrices(content, LIVE)),
      ).toMatchObject({
        code: ErrorCode.VALIDATION_FAILED,
        details: [
          { field: 'sizes.0.priceHalalas', constraints: ['isLivePrice'] },
          {
            field: 'cuttings.0.extraPriceHalalas',
            constraints: ['isLivePrice'],
          },
          {
            field: 'packagings.0.extraPriceHalalas',
            constraints: ['isLivePrice'],
          },
        ],
      });
    });
  });
});

describe('Product.assertOrderType', () => {
  const DISH = '00000000-0000-4000-8000-0000000000aa';
  const cooked = { ...CONTENT, orderType: 'cooked' as const, dishId: DISH };

  it('accepts a cooked product of JAZLA with its dish, and every other type without one', () => {
    expect(errorOf(() => Product.assertOrderType(cooked, true))).toBeNull();
    expect(errorOf(() => Product.assertOrderType(CONTENT, false))).toBeNull();
    expect(
      errorOf(() =>
        Product.assertOrderType({ ...CONTENT, orderType: 'adha' }, false),
      ),
    ).toBeNull();
  });

  it('refuses an Adha product without a cutting option: VALIDATION_FAILED adhaNeedsCutting on cuttings (#131)', () => {
    expect(
      errorOf(() =>
        Product.assertOrderType(
          { ...CONTENT, orderType: 'adha', cuttings: [] },
          true,
        ),
      ),
    ).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'cuttings', constraints: ['adhaNeedsCutting'] }],
    });
  });

  it('refuses cooked from a vendor: COOKING_PLATFORM_ONLY', () => {
    expect(errorOf(() => Product.assertOrderType(cooked, false))).toMatchObject(
      { code: 'COOKING_PLATFORM_ONLY' },
    );
  });

  it('needs the dish exactly on a cooked product: VALIDATION_FAILED on dishId', () => {
    expect(
      errorOf(() => Product.assertOrderType({ ...cooked, dishId: null }, true)),
    ).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'dishId', constraints: ['isRequiredForCooked'] }],
    });
    expect(
      errorOf(() =>
        Product.assertOrderType({ ...CONTENT, dishId: DISH }, true),
      ),
    ).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'dishId', constraints: ['isOnlyForCooked'] }],
    });
  });
});

describe('Product.assertFulfilment', () => {
  it('keeps a cooked product delivery only', () => {
    expect(
      errorOf(() => Product.assertFulfilment('cooked', 'delivery')),
    ).toBeNull();
    expect(
      errorOf(() => Product.assertFulfilment('ready_meat', 'both')),
    ).toBeNull();
    expect(
      errorOf(() => Product.assertFulfilment('cooked', 'both')),
    ).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'fulfilment', constraints: ['isDeliveryForCooked'] }],
    });
  });
});

describe('Product.assertCookOptions', () => {
  const option = (dishId: string) => ({ dishId, extraPrice: Money.of(6_000) });

  it('accepts distinct dishes on a ready-meat or Adha product', () => {
    expect(
      errorOf(() =>
        Product.assertCookOptions('ready_meat', [option('a'), option('b')]),
      ),
    ).toBeNull();
    expect(errorOf(() => Product.assertCookOptions('adha', []))).toBeNull();
  });

  it('refuses cook options on a cooked product: COOKING_PLATFORM_ONLY', () => {
    expect(
      errorOf(() => Product.assertCookOptions('cooked', [])),
    ).toMatchObject({ code: 'COOKING_PLATFORM_ONLY' });
  });

  it('refuses a dish named twice: VALIDATION_FAILED on the repeat', () => {
    expect(
      errorOf(() =>
        Product.assertCookOptions('ready_meat', [
          option('a'),
          option('b'),
          option('a'),
        ]),
      ),
    ).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [
        { field: 'cookOptions.2.dishId', constraints: ['isNotRepeated'] },
      ],
    });
  });
});

describe('Product.withOrderType', () => {
  const DISH = '00000000-0000-4000-8000-0000000000aa';
  const OTHER_DISH = '00000000-0000-4000-8000-0000000000ab';
  const legacy: ProductContentInput = {
    ...CONTENT,
    orderType: undefined,
    dishId: undefined,
  };
  const cookedLive = { orderType: 'cooked', dishId: DISH } as const;

  it('defaults a create to ready meat without a dish', () => {
    expect(Product.withOrderType(legacy, null)).toEqual(CONTENT);
  });

  it('keeps the live type and dish when an edit leaves them out', () => {
    expect(Product.withOrderType(legacy, cookedLive)).toMatchObject(cookedLive);
    expect(
      Product.withOrderType(legacy, { orderType: 'adha', dishId: null }),
    ).toMatchObject({ orderType: 'adha', dishId: null });
  });

  it('lets sent values win: a new dish, or another type dropping the dish', () => {
    expect(
      Product.withOrderType({ ...legacy, dishId: OTHER_DISH }, cookedLive),
    ).toMatchObject({ orderType: 'cooked', dishId: OTHER_DISH });
    expect(
      Product.withOrderType({ ...legacy, orderType: 'adha' }, cookedLive),
    ).toMatchObject({ orderType: 'adha', dishId: null });
    expect(
      Product.withOrderType(
        { ...legacy, orderType: 'ready_meat', dishId: null },
        cookedLive,
      ),
    ).toMatchObject({ orderType: 'ready_meat', dishId: null });
  });
});
