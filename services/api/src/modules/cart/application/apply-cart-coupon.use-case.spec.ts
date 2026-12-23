import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FakeCartCatalog } from '../domain/fakes/fake-cart-catalog.fake';
import { FakeCartCoupons } from '../domain/fakes/fake-cart-coupons.fake';
import { FakeCartScheduling } from '../domain/fakes/fake-cart-scheduling.fake';
import { FakeCartSettings } from '../domain/fakes/fake-cart-settings.fake';
import { InMemoryCartRepository } from '../domain/fakes/in-memory-cart.repository.fake';
import { AddCartItemUseCase } from './add-cart-item.use-case';
import { ApplyCartCouponUseCase } from './apply-cart-coupon.use-case';
import { CartPricer } from './cart-pricer';
import { FixedFeatureFlags } from './fixed-feature-flags.fake';
import { ClearCartUseCase } from './clear-cart.use-case';
import { GetCartUseCase } from './get-cart.use-case';
import { LockCartForCheckoutUseCase } from './lock-cart-for-checkout.use-case';
import { RemoveCartCouponUseCase } from './remove-cart-coupon.use-case';
import { RemoveCartItemUseCase } from './remove-cart-item.use-case';

const USER = 'user-1';
const CHOICE = {
  productId: 'naimi',
  sizeId: 's',
  cuttingStyleId: null,
  packaging: null,
  exclusionItemIds: [],
  notes: null,
  cookDishId: null,
};

function setUp() {
  const carts = new InMemoryCartRepository();
  const catalog = new FakeCartCatalog();
  const settings = new FakeCartSettings();
  const coupons = new FakeCartCoupons();
  const transactions = { run: <T>(work: () => Promise<T>) => work() };
  const pricer = new CartPricer(
    catalog,
    settings,
    new FakeCartScheduling(),
    coupons,
    carts,
  );
  catalog.set('naimi', { unitPriceHalalas: 9_999, categoryId: 'lamb' });
  coupons.codes.set('JAZLA10', 10);
  return {
    carts,
    catalog,
    settings,
    coupons,
    add: () =>
      new AddCartItemUseCase(
        carts,
        catalog,
        settings,
        transactions,
        pricer,
        new FixedFeatureFlags(),
      ).execute(USER, { choice: CHOICE, quantity: 2 }, false),
    apply: new ApplyCartCouponUseCase(carts, settings, transactions, pricer),
    remove: new RemoveCartCouponUseCase(carts, settings, transactions, pricer),
    get: new GetCartUseCase(carts, pricer),
    lock: new LockCartForCheckoutUseCase(carts, pricer),
    clear: new ClearCartUseCase(carts, settings, transactions, pricer),
    removeLine: new RemoveCartItemUseCase(
      carts,
      settings,
      transactions,
      pricer,
    ),
  };
}

async function codeOf(work: Promise<unknown>): Promise<unknown> {
  return work.then(
    () => 'resolved',
    (error: unknown) => (error instanceof AppError ? error.code : error),
  );
}

describe('ApplyCartCouponUseCase', () => {
  it('applies a code in any case: the discount off the subtotal, the VAT worked out on the new total', async () => {
    const { apply, add, coupons, get } = setUp();
    await add();

    const cart = await apply.execute(USER, 'jazla10');

    expect(cart.coupon).toEqual({
      code: 'JAZLA10',
      discount: expect.objectContaining({ halalas: 1_999 }) as unknown,
      termsAt: new Date(0),
    });
    expect(cart.subtotal.halalas).toBe(19_998);
    expect(cart.discount.halalas).toBe(1_999);
    expect(cart.total.halalas).toBe(17_999);
    // 17999 x 15 / 115 = 2347.7... -> 2348
    expect(cart.vat.halalas).toBe(2_348);
    expect(coupons.asked.at(-1)).toMatchObject({
      code: 'JAZLA10',
      vendorId: 'vendor-1',
      lines: [{ categoryId: 'lamb' }],
    });
    expect((await get.execute(USER)).coupon?.code).toBe('JAZLA10');
  });

  it('refuses an empty cart with CART_EMPTY and an ordering pause', async () => {
    const { apply, settings } = setUp();
    expect(await codeOf(apply.execute(USER, 'JAZLA10'))).toBe(
      ErrorCode.CART_EMPTY,
    );
    settings.pause();
    expect(await codeOf(apply.execute(USER, 'JAZLA10'))).toBe(
      ErrorCode.ORDERING_PAUSED,
    );
  });

  it('refuses with the engine’s code and keeps the coupon applied before', async () => {
    const { apply, add, coupons, get } = setUp();
    await add();
    await apply.execute(USER, 'JAZLA10');
    coupons.codes.set('OLD', ErrorCode.COUPON_EXPIRED);

    expect(await codeOf(apply.execute(USER, 'old'))).toBe(
      ErrorCode.COUPON_EXPIRED,
    );
    expect(await codeOf(apply.execute(USER, 'unknown'))).toBe(
      ErrorCode.COUPON_NOT_FOUND,
    );
    expect((await get.execute(USER)).coupon?.code).toBe('JAZLA10');
  });
});

describe('the coupon on later reads', () => {
  it('drops a coupon that stopped applying, keeping its refusal for checkout', async () => {
    const { apply, add, coupons, get, lock, carts } = setUp();
    await add();
    await apply.execute(USER, 'JAZLA10');
    coupons.codes.set('JAZLA10', ErrorCode.COUPON_LIMIT_REACHED);

    const locked = await lock.execute(USER);
    expect(locked.coupon).toBeNull();
    expect(locked.discount.halalas).toBe(0);
    expect(locked.couponRefusal?.code).toBe(ErrorCode.COUPON_LIMIT_REACHED);

    coupons.codes.set('JAZLA10', 10);
    // Dropped from the cart: it does not come back by itself.
    expect((await get.execute(USER)).coupon).toBeNull();
    expect((await carts.findByUser(USER))?.couponCode).toBeNull();
  });

  it('rethrows an error that is not a coupon refusal', async () => {
    const { apply, add, coupons, get } = setUp();
    await add();
    await apply.execute(USER, 'JAZLA10');
    coupons.codes.set('JAZLA10', ErrorCode.SERVICE_UNAVAILABLE);

    expect(await codeOf(get.execute(USER))).toBe(ErrorCode.SERVICE_UNAVAILABLE);
  });

  it('goes with the cart: emptying it or removing its last line removes the coupon', async () => {
    const kit = setUp();
    await kit.add();
    await kit.apply.execute(USER, 'JAZLA10');
    await kit.clear.execute(USER);
    expect((await kit.carts.findByUser(USER))?.couponCode).toBeNull();

    const cart = await kit.add();
    await kit.apply.execute(USER, 'JAZLA10');
    await kit.removeLine.execute(USER, cart.lines[0]?.id ?? '');
    expect((await kit.carts.findByUser(USER))?.couponCode).toBeNull();
  });
});
