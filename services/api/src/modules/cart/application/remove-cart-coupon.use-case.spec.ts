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

describe('RemoveCartCouponUseCase', () => {
  it('removes the coupon, and removing none changes nothing', async () => {
    const { apply, add, remove } = setUp();
    await add();
    await apply.execute(USER, 'JAZLA10');

    const cart = await remove.execute(USER);
    expect(cart.coupon).toBeNull();
    expect(cart.total.halalas).toBe(19_998);
    expect((await remove.execute(USER)).total.halalas).toBe(19_998);
  });

  it('refuses while ordering is paused', async () => {
    const { remove, settings } = setUp();
    settings.pause();
    expect(await codeOf(remove.execute(USER))).toBe(ErrorCode.ORDERING_PAUSED);
  });
});
