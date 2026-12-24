import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { FakeCheckoutCartSource } from '../domain/fakes/fake-checkout-cart-source.fake';
import { FakeCheckoutScheduling } from '../domain/fakes/fake-checkout-scheduling.fake';
import { FakeCheckoutSettings } from '../domain/fakes/fake-checkout-settings.fake';
import { ListCheckoutDaysUseCase } from './list-checkout-days.use-case';

function setUp() {
  const carts = new FakeCheckoutCartSource();
  const scheduling = new FakeCheckoutScheduling();
  const settings = new FakeCheckoutSettings();
  carts.cart = {
    vendorId: 'v1',
    lineFulfilments: ['both', 'delivery'],
    cookedDishes: [],
    deliveryAddressId: null,
    orderTypes: ['ready_meat'],
    lines: [],
    total: Money.of(10_000),
  };
  scheduling.days = [
    {
      date: '2026-11-26',
      isAvailable: true,
      reason: null,
      window: null,
      label: null,
      hijriDay: null,
      slots: null,
    },
  ];
  return {
    carts,
    scheduling,
    settings,
    useCase: new ListCheckoutDaysUseCase(carts, scheduling, settings, {
      get: () => Promise.reject(new AppError(ErrorCode.NOT_FOUND)),
    }),
  };
}

/** A cooking cart's days with a kitchen fake recording the point it was asked for. */
function cookingSetUp(address: 'kept' | 'deleted' | 'none') {
  const { carts, scheduling, settings } = setUp();
  carts.cart = {
    ...carts.cart,
    cookedDishes: [{ dishId: 'dish-1', quantity: 2 }],
    deliveryAddressId: address === 'none' ? null : 'address-1',
  };
  const point = { latitude: 24.7, longitude: 46.7 };
  const asked: unknown[] = [];
  const useCase = new ListCheckoutDaysUseCase(
    carts,
    scheduling,
    settings,
    {
      get: (_userId: string, id: string) =>
        address !== 'deleted' && id === 'address-1'
          ? Promise.resolve({ location: point } as never)
          : Promise.reject(new AppError(ErrorCode.NOT_FOUND)),
    },
    {
      daysWithKitchen: (request) => {
        asked.push(request.point);
        // Only a kitchen serving the chosen point cooks that day.
        return Promise.resolve(
          new Set(request.point === null ? [] : request.dates),
        );
      },
    },
  );
  return { useCase, asked, point };
}

describe('ListCheckoutDaysUseCase, a cooking cart', () => {
  it('weighs the kitchens for the chosen delivery address', async () => {
    const { useCase, asked, point } = cookingSetUp('kept');

    const [day] = await useCase.execute('u1', 'delivery');

    expect(asked).toEqual([point]);
    expect(day).toMatchObject({ isAvailable: true });
  });

  it('weighs no point without an address or once it was deleted, and marks the day FULL', async () => {
    for (const address of ['none', 'deleted'] as const) {
      const { useCase, asked } = cookingSetUp(address);

      const [day] = await useCase.execute('u1', 'delivery');

      expect(asked).toEqual([null]);
      expect(day).toMatchObject({ isAvailable: false, reason: 'FULL' });
    }
  });

  it("weighs the sent deliveryAddressId over the cart's, and no point for one not the customer's", async () => {
    const sent = cookingSetUp('none');
    expect(await sent.useCase.execute('u1', 'delivery', 'address-1')).toEqual([
      expect.objectContaining({ isAvailable: true }),
    ]);
    expect(sent.asked).toEqual([sent.point]);

    const foreign = cookingSetUp('kept');
    const [day] = await foreign.useCase.execute('u1', 'delivery', 'address-2');
    expect(foreign.asked).toEqual([null]);
    expect(day).toMatchObject({ isAvailable: false, reason: 'FULL' });
  });
});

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

describe('ListCheckoutDaysUseCase', () => {
  it('asks the scheduling engine for the vendor, the method and the kinds of the cart', async () => {
    const { scheduling, useCase } = setUp();

    const days = await useCase.execute('user-1', 'delivery');

    expect(days).toEqual(scheduling.days);
    expect(scheduling.requests).toEqual([
      {
        vendorId: 'v1',
        method: 'delivery',
        orderTypes: ['ready_meat'],
        lines: [],
      },
    ]);
  });

  it('is FULFILMENT_NOT_SUPPORTED when a product does not allow the method', async () => {
    const { useCase } = setUp();

    expect((await failure(useCase.execute('user-1', 'pickup')))?.code).toBe(
      ErrorCode.FULFILMENT_NOT_SUPPORTED,
    );
  });

  it('is FULFILMENT_NOT_SUPPORTED for a line the public cannot see', async () => {
    const { carts, useCase } = setUp();
    carts.cart = { ...carts.cart, lineFulfilments: ['both', null] };

    expect((await failure(useCase.execute('user-1', 'delivery')))?.code).toBe(
      ErrorCode.FULFILMENT_NOT_SUPPORTED,
    );
  });

  it('answers no days for an Adha cart whose line the public no longer sees (contract §1, #131)', async () => {
    const { carts, scheduling, useCase } = setUp();
    carts.cart = {
      ...carts.cart,
      orderTypes: ['adha'],
      lineFulfilments: [null],
    };

    expect(await useCase.execute('user-1', 'delivery')).toEqual([]);
    expect(scheduling.requests).toEqual([]);
  });

  it('is FULFILMENT_NOT_SUPPORTED for a visible delivery-only Adha line asked for pickup (#131)', async () => {
    const { carts, useCase } = setUp();
    carts.cart = {
      ...carts.cart,
      orderTypes: ['adha'],
      lineFulfilments: ['delivery'],
    };

    expect((await failure(useCase.execute('user-1', 'pickup')))?.code).toBe(
      ErrorCode.FULFILMENT_NOT_SUPPORTED,
    );
  });

  it('is CART_EMPTY for an empty cart', async () => {
    const { carts, useCase } = setUp();
    carts.cart = { ...carts.cart, vendorId: null, lineFulfilments: [] };

    expect((await failure(useCase.execute('user-1', 'delivery')))?.code).toBe(
      ErrorCode.CART_EMPTY,
    );
  });

  it('is ORDERING_PAUSED while paused, with the message', async () => {
    const { settings, scheduling, useCase } = setUp();
    settings.paused = {
      isPaused: true,
      messageAr: 'متوقف',
      messageEn: 'Paused',
    };

    const error = await failure(useCase.execute('user-1', 'delivery'));

    expect(error?.code).toBe(ErrorCode.ORDERING_PAUSED);
    expect(error?.details).toEqual({ messageAr: 'متوقف', messageEn: 'Paused' });
    expect(scheduling.requests).toEqual([]);
  });
});
