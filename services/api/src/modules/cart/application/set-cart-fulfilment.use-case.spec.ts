import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import {
  FAKE_ADDRESS_POINT,
  FakeCartAddresses,
} from '../domain/fakes/fake-cart-addresses.fake';
import type { CartKitchens } from '../domain/ports/cart-kitchens.port';
import { FakeCartCatalog } from '../domain/fakes/fake-cart-catalog.fake';
import { FakeCartCoupons } from '../domain/fakes/fake-cart-coupons.fake';
import { FakeCartScheduling } from '../domain/fakes/fake-cart-scheduling.fake';
import { FakeCartSettings } from '../domain/fakes/fake-cart-settings.fake';
import { InMemoryCartRepository } from '../domain/fakes/in-memory-cart.repository.fake';
import { AddCartItemUseCase } from './add-cart-item.use-case';
import { CartPricer } from './cart-pricer';
import { FixedFeatureFlags } from './fixed-feature-flags.fake';
import { ClearCartUseCase } from './clear-cart.use-case';
import { SetCartFulfilmentUseCase } from './set-cart-fulfilment.use-case';

const USER = 'user-1';
const DAY = '2026-11-28';

function setUp(kitchens?: CartKitchens) {
  const carts = new InMemoryCartRepository();
  const catalog = new FakeCartCatalog();
  const settings = new FakeCartSettings();
  const scheduling = new FakeCartScheduling();
  const addresses = new FakeCartAddresses();
  const transactions = { run: <T>(work: () => Promise<T>) => work() };
  const pricer = new CartPricer(
    catalog,
    settings,
    scheduling,
    new FakeCartCoupons(),
    carts,
  );
  settings.settings = {
    ...settings.settings,
    deliveryFee: Money.of(2_500),
  };
  catalog.set('naimi', { vendorId: 'v1', unitPriceHalalas: 10_000 });
  addresses.set(USER, 'home', true);
  addresses.set(USER, 'far', false);
  const kitchensOn = new FixedFeatureFlags();
  kitchensOn.on.add('kitchens');
  const add = new AddCartItemUseCase(
    carts,
    catalog,
    settings,
    transactions,
    pricer,
    kitchensOn,
  );
  const useCase = new SetCartFulfilmentUseCase(
    carts,
    catalog,
    settings,
    scheduling,
    addresses,
    transactions,
    pricer,
    kitchens,
  );
  const clear = new ClearCartUseCase(carts, settings, transactions, pricer);
  return { carts, catalog, settings, scheduling, add, useCase, clear };
}

const addNaimi = (add: AddCartItemUseCase, productId = 'naimi') =>
  add.execute(
    USER,
    {
      choice: {
        productId,
        sizeId: 's',
        cuttingStyleId: null,
        packaging: null,
        exclusionItemIds: [],
        notes: null,
        cookDishId: null,
      },
      quantity: 1,
    },
    false,
  );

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

describe('SetCartFulfilmentUseCase', () => {
  it('chooses delivery to a covered address: the fee and the window show, the day is checked as ready meat', async () => {
    const { carts, scheduling, add, useCase } = setUp();
    await addNaimi(add);

    const cart = await useCase.execute(USER, {
      method: 'delivery',
      addressId: 'home',
      date: DAY,
      slotId: null,
    });

    expect(carts.locks).toBe(2);
    expect(cart.fulfilment).toEqual({
      method: 'delivery',
      addressId: 'home',
      date: DAY,
      slotId: null,
      window: { start: '16:00', end: '22:00' },
      pickupPoint: null,
      slot: null,
    });
    expect(cart.deliveryFee.halalas).toBe(2_500);
    expect(cart.total.halalas).toBe(12_500);
    expect(scheduling.requests).toEqual([
      expect.objectContaining({
        vendorId: 'v1',
        method: 'delivery',
        orderTypes: ['ready_meat'],
        date: DAY,
        slotId: null,
      }),
    ]);
  });

  it('keeps an Adha cart’s slot: the engine checks it with the lines, and the cart shows the slot’s window, for pickup too (#131)', async () => {
    const { catalog, scheduling, add, useCase } = setUp();
    catalog.set('naimi', {
      vendorId: 'v1',
      unitPriceHalalas: 10_000,
      orderType: 'adha',
    });
    scheduling.slots.set('slot-2', {
      id: 'slot-2',
      start: '13:00',
      end: '17:00',
    });
    await addNaimi(add);

    const cart = await useCase.execute(USER, {
      method: 'pickup',
      addressId: null,
      date: DAY,
      slotId: 'slot-2',
    });

    expect(cart.fulfilment).toMatchObject({
      method: 'pickup',
      slotId: 'slot-2',
      slot: { id: 'slot-2', start: '13:00', end: '17:00' },
      window: { start: '13:00', end: '17:00' },
    });
    expect(scheduling.requests).toEqual([
      expect.objectContaining({
        orderTypes: ['adha'],
        slotId: 'slot-2',
        lines: [
          expect.objectContaining({
            orderType: 'adha',
            cuttingStyleId: null,
            cookDishId: null,
            quantity: 1,
          }),
        ],
      }),
    ]);
  });

  it('chooses pickup: no fee, the pickup point shows', async () => {
    const { add, useCase } = setUp();
    await addNaimi(add);

    const cart = await useCase.execute(USER, {
      method: 'pickup',
      addressId: null,
      date: DAY,
      slotId: null,
    });

    expect(cart.fulfilment).toMatchObject({
      method: 'pickup',
      addressId: null,
      window: null,
      pickupPoint: { name: { ar: 'v1', en: 'v1' }, hours: null },
    });
    expect(cart.deliveryFee.halalas).toBe(0);
  });

  it('is CART_EMPTY for an empty cart', async () => {
    const { useCase } = setUp();

    const error = await failure(
      useCase.execute(USER, {
        method: 'pickup',
        addressId: null,
        date: DAY,
        slotId: null,
      }),
    );

    expect(error?.code).toBe(ErrorCode.CART_EMPTY);
  });

  it('is FULFILMENT_NOT_SUPPORTED when a product does not allow the method', async () => {
    const { catalog, add, useCase } = setUp();
    catalog.set('naimi', { fulfilment: 'pickup' });
    await addNaimi(add);

    const error = await failure(
      useCase.execute(USER, {
        method: 'delivery',
        addressId: 'home',
        date: DAY,
        slotId: null,
      }),
    );

    expect(error?.code).toBe(ErrorCode.FULFILMENT_NOT_SUPPORTED);
  });

  it('delivers a cooking cart only: pickup is FULFILMENT_NOT_SUPPORTED, delivery checks the day as cooked', async () => {
    const { catalog, scheduling, add, useCase } = setUp();
    catalog.set('naimi', { cookOptions: { kabsa: 6_000 } });
    await add.execute(
      USER,
      {
        choice: {
          productId: 'naimi',
          sizeId: 's',
          cuttingStyleId: null,
          packaging: null,
          exclusionItemIds: [],
          notes: null,
          cookDishId: 'kabsa',
        },
        quantity: 1,
      },
      false,
    );

    const pickup = await failure(
      useCase.execute(USER, {
        method: 'pickup',
        addressId: null,
        date: DAY,
        slotId: null,
      }),
    );
    await useCase.execute(USER, {
      method: 'delivery',
      addressId: 'home',
      date: DAY,
      slotId: null,
    });

    expect(pickup?.code).toBe(ErrorCode.FULFILMENT_NOT_SUPPORTED);
    expect(scheduling.requests.at(-1)?.orderTypes).toEqual(['cooked']);
  });

  it('is NOT_FOUND for an address not the customer’s, ADDRESS_NOT_COVERED outside every zone', async () => {
    const { add, useCase } = setUp();
    await addNaimi(add);

    const missing = await failure(
      useCase.execute(USER, {
        method: 'delivery',
        addressId: 'other',
        date: DAY,
        slotId: null,
      }),
    );
    const far = await failure(
      useCase.execute(USER, {
        method: 'delivery',
        addressId: 'far',
        date: DAY,
        slotId: null,
      }),
    );

    expect(missing?.code).toBe(ErrorCode.NOT_FOUND);
    expect(far?.code).toBe(ErrorCode.ADDRESS_NOT_COVERED);
  });

  it('passes on DAY_FULL and DAY_NOT_AVAILABLE, nothing saved', async () => {
    const { carts, scheduling, add, useCase } = setUp();
    await addNaimi(add);
    scheduling.full.add(DAY);
    scheduling.unavailable.set('2026-11-27', 'PAST_CUTOFF');

    const full = await failure(
      useCase.execute(USER, {
        method: 'pickup',
        addressId: null,
        date: DAY,
        slotId: null,
      }),
    );
    const late = await failure(
      useCase.execute(USER, {
        method: 'pickup',
        addressId: null,
        date: '2026-11-27',
        slotId: null,
      }),
    );

    expect(full?.code).toBe(ErrorCode.DAY_FULL);
    expect(late?.code).toBe(ErrorCode.DAY_NOT_AVAILABLE);
    expect(late?.details).toEqual({ reason: 'PAST_CUTOFF' });
    expect((await carts.findByUser(USER))?.fulfilment).toBeNull();
  });

  it('refuses while orders are paused', async () => {
    const { settings, add, useCase } = setUp();
    await addNaimi(add);
    settings.pause();

    const error = await failure(
      useCase.execute(USER, {
        method: 'pickup',
        addressId: null,
        date: DAY,
        slotId: null,
      }),
    );

    expect(error?.code).toBe(ErrorCode.ORDERING_PAUSED);
  });

  it('is dropped when the cart is emptied or replaced by another store', async () => {
    const { carts, catalog, add, useCase, clear } = setUp();
    await addNaimi(add);
    await useCase.execute(USER, {
      method: 'pickup',
      addressId: null,
      date: DAY,
      slotId: null,
    });
    await clear.execute(USER);
    expect((await carts.findByUser(USER))?.fulfilment).toBeNull();

    await addNaimi(add);
    await useCase.execute(USER, {
      method: 'pickup',
      addressId: null,
      date: DAY,
      slotId: null,
    });
    catalog.set('harri', { vendorId: 'v2' });
    await add.execute(
      USER,
      {
        choice: {
          productId: 'harri',
          sizeId: 's',
          cuttingStyleId: null,
          packaging: null,
          exclusionItemIds: [],
          notes: null,
          cookDishId: null,
        },
        quantity: 1,
      },
      true,
    );
    expect((await carts.findByUser(USER))?.fulfilment).toBeNull();
  });

  describe('a cooking cart (QA K-3)', () => {
    function cooking(fits: boolean) {
      const asked: unknown[] = [];
      const set = setUp({
        daysWithKitchen: (request) => {
          asked.push(request);
          return Promise.resolve(new Set(fits ? request.dates : []));
        },
      });
      set.catalog.set('naimi', {
        vendorId: 'v1',
        unitPriceHalalas: 12_500,
        cookOptions: { kabsa: 6_000 },
      });
      return { ...set, asked };
    }
    const addCooked = (add: AddCartItemUseCase) =>
      add.execute(
        USER,
        {
          choice: {
            productId: 'naimi',
            sizeId: 's',
            cuttingStyleId: null,
            packaging: null,
            exclusionItemIds: [],
            notes: null,
            cookDishId: 'kabsa',
          },
          quantity: 4,
        },
        false,
      );
    const deliver = {
      method: 'delivery',
      addressId: 'home',
      date: DAY,
      slotId: null,
    } as const;

    it('is DAY_FULL when no kitchen fits the dishes at the address that day, nothing saved', async () => {
      const { add, useCase, carts, asked } = cooking(false);
      await addCooked(add);

      expect((await failure(useCase.execute(USER, deliver)))?.code).toBe(
        ErrorCode.DAY_FULL,
      );
      expect(asked).toEqual([
        {
          dishes: [{ dishId: 'kabsa', quantity: 4 }],
          point: FAKE_ADDRESS_POINT,
          dates: [DAY],
        },
      ]);
      expect((await carts.findByUser(USER))?.fulfilment ?? null).toBeNull();
    });

    it('saves the day a kitchen fits; a cart with no cook line never asks', async () => {
      const fitting = cooking(true);
      await addCooked(fitting.add);
      expect(
        (await fitting.useCase.execute(USER, deliver)).fulfilment,
      ).toMatchObject({ date: DAY });

      const plain = cooking(false);
      await addNaimi(plain.add);
      await plain.useCase.execute(USER, deliver);
      expect(plain.asked).toEqual([]);
    });
  });
});
