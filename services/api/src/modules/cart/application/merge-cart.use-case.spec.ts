import { FakeCartCoupons } from '../domain/fakes/fake-cart-coupons.fake';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FakeCartCatalog } from '../domain/fakes/fake-cart-catalog.fake';
import { FakeCartScheduling } from '../domain/fakes/fake-cart-scheduling.fake';
import { FakeCartSettings } from '../domain/fakes/fake-cart-settings.fake';
import { InMemoryCartRepository } from '../domain/fakes/in-memory-cart.repository.fake';
import type { LineChoice } from '../domain/line-choice.type';
import { AddCartItemUseCase } from './add-cart-item.use-case';
import { CartPricer } from './cart-pricer';
import { FixedFeatureFlags } from './fixed-feature-flags.fake';
import { MergeCartUseCase } from './merge-cart.use-case';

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
const line = (quantity: number, over: Partial<LineChoice> = {}) => ({
  choice: choice(over),
  quantity,
});

function setUp() {
  const carts = new InMemoryCartRepository();
  const catalog = new FakeCartCatalog();
  const settings = new FakeCartSettings();
  const pricer = new CartPricer(
    catalog,
    settings,
    new FakeCartScheduling(),
    new FakeCartCoupons(),
    carts,
  );
  const transactions = { run: <T>(work: () => Promise<T>) => work() };
  const outcomes = new Map<string, unknown>();
  const useCase = new MergeCartUseCase(
    carts,
    catalog,
    settings,
    transactions,
    {
      runOnce: async <T>(op: string, key: string, work: () => Promise<T>) => {
        const id = `${op}:${key}`;
        if (outcomes.has(id)) {
          return outcomes.get(id) as T;
        }
        const result = await work();
        outcomes.set(id, result);
        return result;
      },
    },
    pricer,
  );
  const add = new AddCartItemUseCase(
    carts,
    catalog,
    settings,
    transactions,
    pricer,
    new FixedFeatureFlags(),
  );
  catalog.set('naimi', { vendorId: 'v1', unitPriceHalalas: 97_000 });
  catalog.set('harri', { vendorId: 'v1', unitPriceHalalas: 80_000 });
  catalog.set('lamb', { vendorId: 'v2', unitPriceHalalas: 50_000 });
  return { carts, catalog, settings, useCase, add, outcomes };
}

describe('MergeCartUseCase', () => {
  it('moves the guest lines into an empty cart at the server’s prices, under the cart lock', async () => {
    const { carts, useCase } = setUp();

    const merged = await useCase.execute(USER, 'merge-1', [
      line(2),
      line(1, { productId: 'harri' }),
    ]);

    expect(carts.locks).toBe(1);
    expect(merged.replacedPreviousCart).toBe(false);
    expect(merged.skippedCount).toBe(0);
    expect(merged.cart.vendorId).toBe('v1');
    expect(
      merged.cart.lines.map((l) => [l.line.choice.productId, l.line.quantity]),
    ).toEqual([
      ['naimi', 2],
      ['harri', 1],
    ]);
    expect(merged.cart.subtotal.halalas).toBe(274_000);
  });

  it('sums the same choice into the account cart of the same store, capped at 99, and takes today’s price', async () => {
    const { catalog, useCase, add } = setUp();
    await add.execute(USER, line(90, { exclusionItemIds: ['a', 'b'] }), false);
    await add.execute(USER, line(1, { notes: 'بدون شحم' }), false);
    catalog.set('naimi', { unitPriceHalalas: 99_000 });

    const merged = await useCase.execute(USER, 'merge-1', [
      line(20, { exclusionItemIds: ['a', 'b'] }),
      line(1, { productId: 'harri' }),
    ]);

    expect(merged.replacedPreviousCart).toBe(false);
    expect(merged.skippedCount).toBe(0);
    expect(
      merged.cart.lines.map((l) => [
        l.line.choice.productId,
        l.line.choice.notes,
        l.line.quantity,
        l.line.unitPrice.halalas,
      ]),
    ).toEqual([
      ['naimi', null, 99, 99_000],
      // Untouched: keeps the price the customer accepted.
      ['naimi', 'بدون شحم', 1, 97_000],
      ['harri', null, 1, 80_000],
    ]);
  });

  it('replaces an account cart of another kind of order, same store, with a cooking guest cart (KIT-API-1)', async () => {
    const { catalog, useCase, add } = setUp();
    catalog.set('naimi', { cookOptions: { kabsa: 6_000 } });
    await add.execute(USER, line(1, { productId: 'harri' }), false);

    const merged = await useCase.execute(USER, 'merge-cook', [
      line(2, { cookDishId: 'kabsa' }),
    ]);

    expect(merged.replacedPreviousCart).toBe(true);
    expect(merged.cart.orderTypes).toEqual(['cooked']);
    expect(merged.cart.lines.map((l) => l.line.quantity)).toEqual([2]);
  });

  it('replaces an account cart of another store with the guest cart, dropping its fulfilment', async () => {
    const { carts, useCase, add } = setUp();
    await add.execute(USER, line(3, { productId: 'lamb' }), false);
    const before = await carts.lockForWrite(USER);
    before.setFulfilment({
      method: 'pickup',
      addressId: null,
      date: '2026-12-01',
      slotId: null,
    });
    await carts.save(before);

    const merged = await useCase.execute(USER, 'merge-1', [line(2)]);

    expect(merged.replacedPreviousCart).toBe(true);
    expect(merged.cart.vendorId).toBe('v1');
    expect(merged.cart.fulfilment).toBeNull();
    expect(merged.cart.lines.map((l) => l.line.choice.productId)).toEqual([
      'naimi',
    ]);
  });

  it('skips and counts lines the catalog refuses and lines of a second store', async () => {
    const { catalog, useCase } = setUp();
    catalog.set('off', { vendorId: 'v1', refusals: ['PRODUCT_UNAVAILABLE'] });
    catalog.set('needs-cut', { vendorId: 'v1', refusals: ['OPTION_REQUIRED'] });

    const merged = await useCase.execute(USER, 'merge-1', [
      line(1, { productId: 'off' }),
      line(1, { productId: 'gone' }),
      line(1, { productId: 'lamb' }),
      line(1, { productId: 'needs-cut' }),
      line(2),
    ]);

    // The first line that can be ordered (lamb, v2) names the store.
    expect(merged.cart.vendorId).toBe('v2');
    expect(merged.cart.lines.map((l) => l.line.choice.productId)).toEqual([
      'lamb',
    ]);
    expect(merged.skippedCount).toBe(4);
    expect(merged.replacedPreviousCart).toBe(false);
  });

  it('changes nothing when no guest line can be ordered', async () => {
    const { useCase, add } = setUp();
    await add.execute(USER, line(1, { productId: 'lamb' }), false);

    const merged = await useCase.execute(USER, 'merge-1', [
      line(1, { productId: 'gone' }),
    ]);

    expect(merged).toMatchObject({
      replacedPreviousCart: false,
      skippedCount: 1,
    });
    expect(merged.cart.lines.map((l) => l.line.choice.productId)).toEqual([
      'lamb',
    ]);
  });

  it('answers the first result again for the same mergeId and adds nothing', async () => {
    const { useCase, add } = setUp();
    await add.execute(USER, line(1, { productId: 'lamb' }), false);
    const guest = [line(2), line(1, { productId: 'gone' })];
    const first = await useCase.execute(USER, 'merge-1', guest);

    const again = await useCase.execute(USER, 'merge-1', guest);

    expect(first.replacedPreviousCart).toBe(true);
    expect(again.replacedPreviousCart).toBe(true);
    expect(again.skippedCount).toBe(1);
    expect(again.cart.lines.map((l) => l.line.quantity)).toEqual([2]);
    const other = await useCase.execute(USER, 'merge-2', guest);
    expect(other.replacedPreviousCart).toBe(false);
    expect(other.cart.lines.map((l) => l.line.quantity)).toEqual([4]);
  });

  it('refuses while orders are paused, nothing changed', async () => {
    const { carts, settings, useCase } = setUp();
    settings.pause();

    const caught = await useCase
      .execute(USER, 'merge-1', [line(1)])
      .catch((error: unknown) => error);

    expect(caught).toBeInstanceOf(AppError);
    expect((caught as AppError).code).toBe(ErrorCode.ORDERING_PAUSED);
    expect(carts.locks).toBe(0);
  });
});
