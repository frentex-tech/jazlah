import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FakeCartCatalog } from '../domain/fakes/fake-cart-catalog.fake';
import { FakeCartSettings } from '../domain/fakes/fake-cart-settings.fake';
import { FakeCartCoupons } from '../domain/fakes/fake-cart-coupons.fake';
import { FakeCartScheduling } from '../domain/fakes/fake-cart-scheduling.fake';
import { InMemoryCartRepository } from '../domain/fakes/in-memory-cart.repository.fake';
import type { LineChoice } from '../domain/line-choice.type';
import { AddCartItemUseCase } from './add-cart-item.use-case';
import { CartPricer } from './cart-pricer';
import { FixedFeatureFlags } from './fixed-feature-flags.fake';

const USER = 'user-1';
const choice = (over: Partial<LineChoice> = {}): LineChoice => ({
  productId: 'naimi',
  sizeId: 'size-1',
  cuttingStyleId: null,
  packaging: null,
  exclusionItemIds: [],
  notes: null,
  cookDishId: null,
  ...over,
});

function setUp() {
  const carts = new InMemoryCartRepository();
  const catalog = new FakeCartCatalog();
  const settings = new FakeCartSettings();
  const flags = new FixedFeatureFlags();
  flags.on.add('kitchens');
  const useCase = new AddCartItemUseCase(
    carts,
    catalog,
    settings,
    { run: (work) => work() },
    new CartPricer(
      catalog,
      settings,
      new FakeCartScheduling(),
      new FakeCartCoupons(),
      carts,
    ),
    flags,
  );
  catalog.set('naimi', { vendorId: 'v1', unitPriceHalalas: 97_000 });
  return { carts, catalog, settings, flags, useCase };
}

const failure = (promise: Promise<unknown>): Promise<AppError | null> =>
  promise.then(
    () => null,
    (caught: unknown) => {
      if (caught instanceof AppError) {
        return caught;
      }
      throw caught;
    },
  );

describe('AddCartItemUseCase', () => {
  it('adds a line at the price of today, under the cart lock, and prices the cart', async () => {
    const { carts, useCase } = setUp();

    const cart = await useCase.execute(
      USER,
      { choice: choice(), quantity: 2 },
      false,
    );

    expect(carts.locks).toBe(1);
    expect(cart.vendorId).toBe('v1');
    expect(cart.lines).toHaveLength(1);
    expect(cart.lines[0]?.line.unitPrice.halalas).toBe(97_000);
    expect(cart.subtotal.halalas).toBe(194_000);
    // 194000 × 15 / 115 = 25304.35 → 25304
    expect(cart.vat.halalas).toBe(25_304);
    expect(cart.canCheckout).toBe(true);
  });

  it('adds the same choice to its line, "without" items in any order', async () => {
    const { useCase } = setUp();
    await useCase.execute(
      USER,
      { choice: choice({ exclusionItemIds: ['a', 'b'] }), quantity: 1 },
      false,
    );

    const cart = await useCase.execute(
      USER,
      { choice: choice({ exclusionItemIds: ['b', 'a'] }), quantity: 3 },
      false,
    );

    expect(cart.lines.map((line) => line.line.quantity)).toEqual([4]);
  });

  it('keeps a choice that differs only by its note on its own line', async () => {
    const { useCase } = setUp();
    await useCase.execute(USER, { choice: choice(), quantity: 1 }, false);

    const cart = await useCase.execute(
      USER,
      { choice: choice({ notes: 'بدون شحم' }), quantity: 1 },
      false,
    );

    expect(cart.lines).toHaveLength(2);
  });

  it('refuses past 99 of one choice, nothing changed', async () => {
    const { carts, useCase } = setUp();
    await useCase.execute(USER, { choice: choice(), quantity: 98 }, false);

    const error = await failure(
      useCase.execute(USER, { choice: choice(), quantity: 2 }, false),
    );

    expect(error?.code).toBe(ErrorCode.VALIDATION_FAILED);
    expect(error?.details).toEqual([
      { field: 'quantity', constraints: ['max'] },
    ]);
    expect((await carts.findByUser(USER))?.lines[0]?.quantity).toBe(98);
  });

  it('refuses the product of another store, naming the store of the cart, unless replacing', async () => {
    const { catalog, useCase } = setUp();
    catalog.set('harri', { vendorId: 'v2', unitPriceHalalas: 50_000 });
    await useCase.execute(USER, { choice: choice(), quantity: 1 }, false);

    const error = await failure(
      useCase.execute(
        USER,
        { choice: choice({ productId: 'harri' }), quantity: 1 },
        false,
      ),
    );
    expect(error?.code).toBe(ErrorCode.CART_VENDOR_MISMATCH);
    expect(error?.details).toEqual({
      vendorId: 'v1',
      vendorName: { ar: 'v1', en: 'v1' },
    });

    const replaced = await useCase.execute(
      USER,
      { choice: choice({ productId: 'harri' }), quantity: 1 },
      true,
    );
    expect(replaced.vendorId).toBe('v2');
    expect(replaced.lines.map((line) => line.line.choice.productId)).toEqual([
      'harri',
    ]);
  });

  it('reports the first refusal in the order of the contract, nothing saved', async () => {
    const { carts, catalog, useCase } = setUp();
    catalog.set('naimi', {
      refusals: ['OPTION_REQUIRED', 'INCOMPATIBLE_CUTTING_PACKAGING'],
    });

    const error = await failure(
      useCase.execute(USER, { choice: choice(), quantity: 1 }, false),
    );

    expect(error?.code).toBe(ErrorCode.INCOMPATIBLE_CUTTING_PACKAGING);
    expect(await carts.findByUser(USER)).toBeNull();
  });

  it('refuses a product the public cannot see', async () => {
    const { useCase } = setUp();

    const error = await failure(
      useCase.execute(
        USER,
        { choice: choice({ productId: 'gone' }), quantity: 1 },
        false,
      ),
    );

    expect(error?.code).toBe(ErrorCode.PRODUCT_UNAVAILABLE);
  });

  it('refuses while orders are paused, with the message of the admin', async () => {
    const { carts, settings, useCase } = setUp();
    settings.pause();

    const error = await failure(
      useCase.execute(USER, { choice: choice(), quantity: 1 }, false),
    );

    expect(error?.code).toBe(ErrorCode.ORDERING_PAUSED);
    expect(error?.details).toEqual({ messageAr: 'متوقف', messageEn: 'Paused' });
    expect(carts.locks).toBe(0);
  });

  describe('cooking (KIT-API-1)', () => {
    function cooking() {
      const set = setUp();
      set.catalog.set('naimi', {
        vendorId: 'v1',
        unitPriceHalalas: 12_500,
        cookOptions: { kabsa: 6_000 },
      });
      set.catalog.set('mandi', {
        vendorId: 'v1',
        unitPriceHalalas: 18_000,
        orderType: 'cooked',
        fulfilment: 'delivery',
      });
      return set;
    }

    it('adds a cook line at (size + cook extra) × quantity, cooked, delivered only', async () => {
      const { useCase } = cooking();

      const cart = await useCase.execute(
        USER,
        { choice: choice({ cookDishId: 'kabsa' }), quantity: 4 },
        false,
      );

      expect(cart.lines[0]?.line.unitPrice.halalas).toBe(18_500);
      expect(cart.subtotal.halalas).toBe(74_000);
      expect(cart.lines[0]?.display.cook).toEqual({
        id: 'kabsa',
        name: { ar: 'kabsa', en: 'kabsa' },
      });
      expect(cart.lines[0]?.orderType).toBe('cooked');
      expect(cart.orderTypes).toEqual(['cooked']);
      expect(cart.lines[0]?.fulfilment).toBe('delivery');
    });

    it('keeps the same choice with and without cooking on two lines', async () => {
      const { useCase } = cooking();
      await useCase.execute(
        USER,
        { choice: choice({ cookDishId: 'kabsa' }), quantity: 1 },
        false,
      );

      const cart = await useCase.execute(
        USER,
        { choice: choice({ cookDishId: 'kabsa' }), quantity: 2 },
        false,
      );

      expect(cart.lines.map((line) => line.line.quantity)).toEqual([3]);
    });

    it('refuses a cook dish while kitchens are off, nothing changed', async () => {
      const { carts, flags, useCase } = cooking();
      flags.on.delete('kitchens');

      const error = await failure(
        useCase.execute(
          USER,
          { choice: choice({ cookDishId: 'kabsa' }), quantity: 1 },
          false,
        ),
      );

      expect(error?.code).toBe(ErrorCode.FEATURE_DISABLED);
      expect(error?.details).toEqual({ feature: 'kitchens' });
      expect(await carts.findByUser(USER)).toBeNull();
    });

    it('refuses a dish the product is not cooked as: OPTION_NOT_IN_PRODUCT', async () => {
      const { useCase } = cooking();

      const error = await failure(
        useCase.execute(
          USER,
          { choice: choice({ cookDishId: 'mandi-dish' }), quantity: 1 },
          false,
        ),
      );

      expect(error?.code).toBe(ErrorCode.OPTION_NOT_IN_PRODUCT);
    });

    it.each([
      [
        'a cook line into a ready-meat cart',
        {},
        { cookDishId: 'kabsa' },
        'ready_meat',
        'cooked',
      ],
      [
        'a cooked product into a ready-meat cart',
        {},
        { productId: 'mandi' },
        'ready_meat',
        'cooked',
      ],
      [
        'a ready-meat line into a cooking cart',
        { cookDishId: 'kabsa' },
        {},
        'cooked',
        'ready_meat',
      ],
    ] as const)(
      'refuses %s with COOKING_CART_ISOLATED before the store, same store',
      async (_name, first, second, cartOrderType, productOrderType) => {
        const { carts, useCase } = cooking();
        await useCase.execute(
          USER,
          { choice: choice(first), quantity: 1 },
          false,
        );

        const error = await failure(
          useCase.execute(USER, { choice: choice(second), quantity: 1 }, false),
        );

        expect(error?.code).toBe(ErrorCode.COOKING_CART_ISOLATED);
        expect(error?.details).toEqual({ cartOrderType, productOrderType });
        expect((await carts.findByUser(USER))?.lines).toHaveLength(1);
      },
    );

    it('checks cooking isolation before the store', async () => {
      const { catalog, useCase } = cooking();
      catalog.set('harri', { vendorId: 'v2', cookOptions: { kabsa: 6_000 } });
      await useCase.execute(USER, { choice: choice(), quantity: 1 }, false);

      const error = await failure(
        useCase.execute(
          USER,
          {
            choice: choice({ productId: 'harri', cookDishId: 'kabsa' }),
            quantity: 1,
          },
          false,
        ),
      );

      expect(error?.code).toBe(ErrorCode.COOKING_CART_ISOLATED);
    });

    it('with replaceCart empties a cart of another kind, same store, and its fulfilment, then adds', async () => {
      const { carts, useCase } = cooking();
      await useCase.execute(USER, { choice: choice(), quantity: 2 }, false);
      const saved = await carts.findByUser(USER);
      saved?.setFulfilment({
        method: 'pickup',
        addressId: null,
        date: '2026-12-24',
        slotId: null,
      });
      if (saved) {
        await carts.save(saved);
      }

      const cart = await useCase.execute(
        USER,
        { choice: choice({ cookDishId: 'kabsa' }), quantity: 1 },
        true,
      );

      expect(cart.lines.map((line) => line.orderType)).toEqual(['cooked']);
      expect(cart.fulfilment).toBeNull();
      expect(cart.vendorId).toBe('v1');
    });
  });
});
