import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FakeCartCatalog } from '../domain/fakes/fake-cart-catalog.fake';
import { FakeCartSettings } from '../domain/fakes/fake-cart-settings.fake';
import { FakeCartCoupons } from '../domain/fakes/fake-cart-coupons.fake';
import { FakeCartScheduling } from '../domain/fakes/fake-cart-scheduling.fake';
import { InMemoryCartRepository } from '../domain/fakes/in-memory-cart.repository.fake';
import { AddCartItemUseCase } from './add-cart-item.use-case';
import { CartPricer } from './cart-pricer';
import { FixedFeatureFlags } from './fixed-feature-flags.fake';
import { GetCartUseCase } from './get-cart.use-case';
import { UpdateCartItemUseCase } from './update-cart-item.use-case';

const USER = 'user-1';
const CHOICE = {
  productId: 'naimi',
  sizeId: 'size-1',
  cuttingStyleId: null,
  packaging: null,
  exclusionItemIds: [],
  notes: null,
  cookDishId: null,
};

async function setUp() {
  const carts = new InMemoryCartRepository();
  const catalog = new FakeCartCatalog();
  const settings = new FakeCartSettings();
  const transactions = { run: <T>(work: () => Promise<T>) => work() };
  const pricer = new CartPricer(
    catalog,
    settings,
    new FakeCartScheduling(),
    new FakeCartCoupons(),
    carts,
  );
  catalog.set('naimi', { vendorId: 'v1', unitPriceHalalas: 95_000 });
  const added = await new AddCartItemUseCase(
    carts,
    catalog,
    settings,
    transactions,
    pricer,
    new FixedFeatureFlags(),
  ).execute(USER, { choice: CHOICE, quantity: 1 }, false);
  const flags = new FixedFeatureFlags();
  flags.on.add('kitchens');
  const useCase = new UpdateCartItemUseCase(
    carts,
    catalog,
    settings,
    transactions,
    pricer,
    flags,
  );
  const lineId = added.lines[0]?.id ?? '';
  return { carts, catalog, settings, flags, useCase, pricer, lineId };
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

describe('UpdateCartItemUseCase', () => {
  it('sets the quantity under the cart lock', async () => {
    const { carts, useCase, lineId } = await setUp();

    const cart = await useCase.execute(USER, lineId, 3);

    expect(carts.locks).toBe(2);
    expect(cart.lines[0]?.line.quantity).toBe(3);
    expect(cart.subtotal.halalas).toBe(285_000);
  });

  it('accepts a changed price when the same quantity is sent, clearing PRICE_CHANGED', async () => {
    const { carts, catalog, useCase, pricer, lineId } = await setUp();
    catalog.set('naimi', { unitPriceHalalas: 97_000 });
    const before = await new GetCartUseCase(carts, pricer).execute(USER);
    expect(before.issues).toEqual([
      {
        code: 'PRICE_CHANGED',
        lineId,
        oldUnitPrice: expect.objectContaining({ halalas: 95_000 }) as unknown,
        newUnitPrice: expect.objectContaining({ halalas: 97_000 }) as unknown,
      },
    ]);
    expect(before.canCheckout).toBe(false);

    const after = await useCase.execute(USER, lineId, 1);

    expect(after.lines[0]?.line.unitPrice.halalas).toBe(97_000);
    expect(after.issues).toEqual([]);
    expect(after.canCheckout).toBe(true);
  });

  it('is NOT_FOUND for a line not in the cart', async () => {
    const { useCase } = await setUp();

    expect((await failure(useCase.execute(USER, 'other', 1)))?.code).toBe(
      ErrorCode.NOT_FOUND,
    );
  });

  it('is SIZE_UNAVAILABLE when the size is switched off, PRODUCT_UNAVAILABLE otherwise', async () => {
    const { catalog, useCase, lineId } = await setUp();
    catalog.set('naimi', { refusals: ['SIZE_UNAVAILABLE'] });
    expect((await failure(useCase.execute(USER, lineId, 2)))?.code).toBe(
      ErrorCode.SIZE_UNAVAILABLE,
    );

    catalog.set('naimi', { refusals: ['OPTION_NOT_IN_PRODUCT'] });
    expect((await failure(useCase.execute(USER, lineId, 2)))?.code).toBe(
      ErrorCode.PRODUCT_UNAVAILABLE,
    );
  });

  it('refuses past 99, and while orders are paused', async () => {
    const { settings, useCase, lineId } = await setUp();
    expect((await failure(useCase.execute(USER, lineId, 100)))?.code).toBe(
      ErrorCode.VALIDATION_FAILED,
    );

    settings.pause();
    expect((await failure(useCase.execute(USER, lineId, 2)))?.code).toBe(
      ErrorCode.ORDERING_PAUSED,
    );
  });

  describe('cook dish (KIT-API-1)', () => {
    it('cooks the line at (size + cook extra), keeping it when left out', async () => {
      const { catalog, useCase, lineId } = await setUp();
      catalog.set('naimi', { cookOptions: { kabsa: 6_000 } });

      const cooked = await useCase.execute(USER, lineId, 2, 'kabsa');
      const kept = await useCase.execute(USER, lineId, 3);

      expect(cooked.lines[0]?.line.unitPrice.halalas).toBe(101_000);
      expect(cooked.lines[0]?.orderType).toBe('cooked');
      expect(kept.lines[0]?.line.choice.cookDishId).toBe('kabsa');
      expect(kept.subtotal.halalas).toBe(303_000);
    });

    it('takes the cooking off with null', async () => {
      const { catalog, useCase, lineId } = await setUp();
      catalog.set('naimi', { cookOptions: { kabsa: 6_000 } });
      await useCase.execute(USER, lineId, 1, 'kabsa');

      const cart = await useCase.execute(USER, lineId, 1, null);

      expect(cart.lines[0]?.line.choice.cookDishId).toBeNull();
      expect(cart.lines[0]?.line.unitPrice.halalas).toBe(95_000);
    });

    it('refuses a dish the product is not cooked as: OPTION_NOT_IN_PRODUCT', async () => {
      const { useCase, lineId } = await setUp();

      const error = await failure(useCase.execute(USER, lineId, 1, 'mandi'));

      expect(error?.code).toBe(ErrorCode.OPTION_NOT_IN_PRODUCT);
    });

    it('refuses a cook dish while kitchens are off: FEATURE_DISABLED', async () => {
      const { flags, useCase, lineId } = await setUp();
      flags.on.delete('kitchens');

      const error = await failure(useCase.execute(USER, lineId, 1, 'kabsa'));

      expect(error?.code).toBe(ErrorCode.FEATURE_DISABLED);
    });
  });
});
