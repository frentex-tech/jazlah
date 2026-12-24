import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { PricedCart, PricedCartLine } from '@modules/cart';
import type { Order } from '@modules/orders';
import { PlaceOrderUseCase } from './place-order.use-case';

const USER = 'user-1';
const KEY = '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90';
const NAME = { ar: 'نعيمي', en: 'Naimi' };

function line(
  id: string,
  overrides: Partial<PricedCartLine> = {},
): PricedCartLine {
  const display = {
    vendorName: { ar: 'م', en: 'S' },
    name: NAME,
    size: { id: 's1', approxWeightGrams: 8000, tag: null },
    cutting: null,
    exclusions: [],
    cook: null,
    dish: null,
    productOrderType: 'ready_meat' as const,
  };
  return {
    id,
    line: {
      id,
      choice: {
        productId: 'p1',
        sizeId: 's1',
        cuttingStyleId: null,
        packaging: 'vacuum',
        exclusionItemIds: [],
        notes: null,
        cookDishId: null,
      },
      quantity: 2,
      unitPrice: Money.of(97_000),
      display,
    },
    display,
    imageUrl: null,
    isAvailable: true,
    fulfilment: 'both',
    orderType: 'ready_meat',
    total: Money.of(194_000),
    ...overrides,
  };
}

function cart(overrides: Partial<PricedCart> = {}): PricedCart {
  return {
    vendorId: 'vendor-1',
    vendorName: { ar: 'م', en: 'S' },
    lines: [line('l1')],
    subtotal: Money.of(194_000),
    coupon: null,
    couponRefusal: null,
    discount: Money.zero(),
    deliveryFee: Money.of(2_500),
    total: Money.of(196_500),
    vat: Money.of(25_630),
    minOrder: Money.of(5_000),
    minOrderRemaining: Money.zero(),
    issues: [],
    fulfilment: {
      method: 'delivery',
      addressId: 'a1',
      date: '2026-11-28',
      window: { start: '14:00', end: '22:00' },
      pickupPoint: null,
      slotId: null,
      slot: null,
    },
    orderTypes: ['ready_meat'],
    canCheckout: true,
    ...overrides,
  };
}

type Setup = Readonly<{
  cart: PricedCart;
  fullName: string | null;
  isCovered: boolean;
  addressMissing: boolean;
  paused: boolean;
  cod: {
    enabled: boolean;
    autoConfirm: boolean;
    maxOrder?: Money;
    allowedOrderTypes?: string[];
  };
  dayError: AppError | null;
  reserveError: AppError | null;
  accountError: AppError | null;
  redeemError: AppError | null;
  /** Null: the wallet is switched off. */
  walletBalance: Money | null;
  pointsError: AppError | null;
}>;

function build(setup: Partial<Setup> = {}) {
  const s: Setup = {
    cart: cart(),
    fullName: 'Abdullah',
    isCovered: true,
    addressMissing: false,
    paused: false,
    cod: { enabled: true, autoConfirm: false },
    dayError: null,
    reserveError: null,
    accountError: null,
    redeemError: null,
    walletBalance: null,
    pointsError: null,
    ...setup,
  };
  const outcomes = new Map<string, unknown>();
  const created: unknown[] = [];
  const transitioned: unknown[] = [];
  const reserved: unknown[] = [];
  const dayRequests: unknown[][] = [];
  let cleared = 0;
  const calls: string[] = [];
  const taken: { amount: number; key: string }[] = [];
  const redeemed: unknown[] = [];
  const pointsPriced: unknown[] = [];
  const pointsRedeemed: unknown[] = [];
  const useCase = new PlaceOrderUseCase(
    { run: <T>(work: () => Promise<T>) => work() },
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
    {
      pause: () =>
        Promise.resolve({
          isPaused: s.paused,
          messageAr: null,
          messageEn: null,
        }),
      cod: () =>
        Promise.resolve({
          enabled: s.cod.enabled,
          maxOrder: s.cod.maxOrder ?? null,
          allowedOrderTypes: s.cod.allowedOrderTypes ?? ['ready_meat'],
          autoConfirm: s.cod.autoConfirm,
        }),
    },
    {
      execute: () => {
        calls.push('cart');
        return Promise.resolve(s.cart);
      },
    },
    {
      execute: () => {
        cleared += 1;
        return Promise.resolve(cart({ lines: [] }));
      },
    },
    {
      lockAccount: () => {
        calls.push('user');
        return s.accountError === null
          ? Promise.resolve({ phone: '+966500000001' })
          : Promise.reject(s.accountError);
      },
      profileOf: () =>
        Promise.resolve({
          fullName: s.fullName,
          email: null,
          preferredLanguage: 'ar',
          isComplete: s.fullName !== null,
        }),
    },
    {
      get: () =>
        s.addressMissing
          ? Promise.reject(new AppError(ErrorCode.NOT_FOUND))
          : Promise.resolve({
              id: 'a1',
              label: 'Home',
              location: { latitude: 24.7, longitude: 46.7 },
              isDefault: true,
              isCovered: s.isCovered,
              isLocked: false,
              city: 'Riyadh',
              district: null,
              street: null,
              building: null,
              shortNationalAddress: null,
              driverInstructions: null,
              createdAt: new Date(),
              updatedAt: new Date(),
            }),
    },
    {
      storeOf: () =>
        Promise.resolve({
          id: 'vendor-1',
          name: { ar: 'م', en: 'S' },
          city: 'Riyadh',
          location: null,
          contactPhone: '+966500000002',
          logoUrl: null,
        }),
      commissionBasisPointsOf: () => Promise.resolve(1250),
    },
    {
      assertDayAvailable: (...args) => {
        dayRequests.push(args);
        return s.dayError === null
          ? Promise.resolve({
              date: '2026-11-28',
              isAvailable: true,
              reason: null,
              window: { start: '14:00', end: '22:00' },
              label: null,
              hijriDay: null,
              slots: null,
            })
          : Promise.reject(s.dayError);
      },
      pickupTerms: () =>
        Promise.resolve({
          isOffered: true,
          window: { start: '14:00', end: '22:00' },
          point: {
            name: { ar: 'م', en: 'S' },
            address: { ar: 'الرياض', en: 'Riyadh' },
            location: null,
            phone: '+966500000002',
            hours: null,
          },
        }),
    },
    {
      reserve: (request) => {
        reserved.push(request);
        return s.reserveError === null
          ? Promise.resolve()
          : Promise.reject(s.reserveError);
      },
    },
    {
      execute: (request) => {
        created.push(request);
        return Promise.resolve({
          id: `order-${created.length}`,
          total: ORDER_TOTAL,
          wallet: Money.zero(),
          walletRestored: Money.zero(),
        } as Order);
      },
    },
    {
      execute: (orderId, to, actor, note) => {
        transitioned.push({ orderId, to, actor, note });
        return Promise.resolve({ id: orderId } as Order);
      },
    },
    {
      execute: (_user, id) => Promise.resolve({ id } as Order),
    },
    {
      redeem: (redemption) => {
        calls.push('redeem');
        redeemed.push(redemption);
        return s.redeemError === null
          ? Promise.resolve()
          : Promise.reject(s.redeemError);
      },
    },
    {
      price: (userId, points, items) => {
        calls.push('price points');
        pointsPriced.push({ userId, points, items });
        return s.pointsError === null
          ? Promise.resolve(Money.of(points))
          : Promise.reject(s.pointsError);
      },
      redeem: (userId, orderId, points) => {
        calls.push('redeem points');
        pointsRedeemed.push({ userId, orderId, points });
        return Promise.resolve();
      },
    },
    { execute: () => Promise.resolve() },
    { activeProvider: undefined },
    {
      create: () => Promise.reject(new Error('Online payment not configured')),
    },
    {
      execute: (order, amount, key) => {
        const balance = s.walletBalance ?? Money.zero();
        if (amount.isGreaterThan(balance)) {
          return Promise.reject(
            new AppError(ErrorCode.WALLET_INSUFFICIENT, {
              details: { balanceHalalas: balance.halalas },
            }),
          );
        }
        taken.push({ amount: amount.halalas, key });
        return Promise.resolve({ ...order, wallet: amount });
      },
    },
    { balanceOf: () => Promise.resolve(s.walletBalance) },
  );
  return {
    useCase,
    created,
    transitioned,
    reserved,
    dayRequests,
    redeemed,
    pointsPriced,
    pointsRedeemed,
    calls,
    taken,
    cleared: () => cleared,
  };
}

const BODY = { paymentMethod: 'cod' };
const ORDER_TOTAL = Money.of(10_000);

async function code(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error instanceof AppError
      ? { code: error.code, details: error.details }
      : error;
  }
  return 'no error';
}

describe('PlaceOrderUseCase', () => {
  it('places an Adha cart on its slot: checked with its lines, the carcasses reserved in the slot, the slot kept, no window stored for pickup (#131)', async () => {
    const adhaLine = (id: string, quantity: number) => {
      const base = line(id);
      return line(id, {
        orderType: 'adha',
        line: {
          ...base.line,
          quantity,
          choice: { ...base.line.choice, cuttingStyleId: 'cut-1' },
        },
      });
    };
    const { useCase, reserved, created, dayRequests } = build({
      cart: cart({
        lines: [adhaLine('l1', 2), adhaLine('l2', 1)],
        orderTypes: ['adha'],
        deliveryFee: Money.zero(),
        fulfilment: {
          method: 'pickup',
          addressId: null,
          date: '2026-11-28',
          slotId: 'slot-2',
          window: { start: '13:00', end: '17:00' },
          pickupPoint: null,
          slot: { id: 'slot-2', start: '13:00', end: '17:00' },
        },
      }),
      walletBalance: Money.of(1_000_000),
    });

    await useCase.execute(USER, KEY, { paymentMethod: 'wallet' });

    expect(dayRequests).toEqual([
      [
        {
          vendorId: 'vendor-1',
          method: 'pickup',
          orderTypes: ['adha'],
          adha: {
            carcasses: 3,
            lines: [
              { lineId: 'l1', cuttingStyleId: 'cut-1', cooked: false },
              { lineId: 'l2', cuttingStyleId: 'cut-1', cooked: false },
            ],
            rescheduling: false,
          },
        },
        '2026-11-28',
        'slot-2',
      ],
    ]);
    expect(reserved).toEqual([
      {
        vendorId: 'vendor-1',
        date: '2026-11-28',
        carcasses: 3,
        adhaSlotId: 'slot-2',
      },
    ]);
    expect(created[0]).toMatchObject({
      orderType: 'adha',
      fulfilment: 'pickup',
      window: null,
      adhaSlotId: 'slot-2',
      carcasses: 3,
    });
  });

  it('refuses cash on delivery for an Adha cart, whatever the settings: PAYMENT_METHOD_NOT_AVAILABLE (#131)', async () => {
    const { useCase, reserved } = build({
      cart: cart({ orderTypes: ['adha'] }),
      cod: {
        enabled: true,
        autoConfirm: false,
        allowedOrderTypes: ['ready_meat', 'adha'],
      },
    });

    expect(await code(useCase.execute(USER, KEY, BODY))).toEqual({
      code: ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE,
      details: { method: 'cod' },
    });
    expect(reserved).toEqual([]);
  });

  it('places a delivery order from the server cart, snapshots it and empties the cart', async () => {
    const { useCase, created, transitioned, reserved, cleared } = build();

    const order = await useCase.execute(USER, KEY, {
      ...BODY,
      notes: 'call me',
    });

    expect(order.id).toBe('order-1');
    expect(cleared()).toBe(1);
    expect(reserved).toEqual([
      { vendorId: 'vendor-1', date: '2026-11-28', carcasses: 0 },
    ]);
    expect(created[0]).toMatchObject({
      userId: USER,
      customer: { name: 'Abdullah', phone: '+966500000001' },
      commissionBasisPoints: 1250,
      orderType: 'ready_meat',
      fulfilment: 'delivery',
      window: { start: '14:00', end: '22:00' },
      savedAddressId: 'a1',
      address: { label: 'Home', city: 'Riyadh' },
      pickupPoint: null,
      paymentMethod: 'cod',
      notes: 'call me',
      vendor: { phone: '+966500000002' },
    });
    expect(created[0]).toMatchObject({
      deliveryFee: Money.of(2_500),
      lines: [
        { quantity: 2, unitPrice: Money.of(97_000), packaging: 'vacuum' },
      ],
    });
    expect(transitioned).toEqual([]);
  });

  it('auto-confirms COD through the state machine in the placement transaction', async () => {
    const { useCase, created, transitioned } = build({
      cod: { enabled: true, autoConfirm: true },
    });

    await useCase.execute(USER, KEY, BODY);

    expect(created[0]).toMatchObject({
      paymentMethod: 'cod',
      savedAddressId: 'a1',
    });
    expect(transitioned).toEqual([
      {
        orderId: 'order-1',
        to: 'confirmed',
        actor: { type: 'system', id: null },
        note: undefined,
      },
    ]);
  });

  it('places a pickup order with the pickup point and no address or window', async () => {
    const { useCase, created, transitioned } = build({
      cart: cart({
        deliveryFee: Money.zero(),
        fulfilment: {
          method: 'pickup',
          addressId: null,
          date: '2026-11-28',
          window: null,
          pickupPoint: null,
          slotId: null,
          slot: null,
        },
      }),
    });

    await useCase.execute(USER, KEY, BODY);

    expect(created[0]).toMatchObject({
      fulfilment: 'pickup',
      window: null,
      savedAddressId: null,
      address: null,
      pickupPoint: { phone: '+966500000002', hours: null },
      deliveryFee: Money.zero(),
    });
    expect(transitioned).toEqual([]);
  });

  it('answers the first order again for the same key and body, placing nothing twice', async () => {
    const { useCase, created, reserved } = build();

    const first = await useCase.execute(USER, KEY, BODY);
    const again = await useCase.execute(USER, KEY, { ...BODY });

    expect(again.id).toBe(first.id);
    expect(created).toHaveLength(1);
    expect(reserved).toHaveLength(1);
  });

  it('refuses the same key with another body: IDEMPOTENCY_KEY_REUSED', async () => {
    const { useCase } = build();
    await useCase.execute(USER, KEY, BODY);

    expect(
      await code(useCase.execute(USER, KEY, { ...BODY, notes: 'other' })),
    ).toMatchObject({ code: ErrorCode.IDEMPOTENCY_KEY_REUSED });
  });

  it('keeps one key of two customers apart', async () => {
    const { useCase, created } = build();

    await useCase.execute('user-1', KEY, BODY);
    await useCase.execute('user-2', KEY, BODY);

    expect(created).toHaveLength(2);
  });

  it.each([
    ['ORDERING_PAUSED', { paused: true }],
    ['CART_EMPTY', { cart: cart({ vendorId: null, lines: [] }) }],
    ['PROFILE_INCOMPLETE', { fullName: null }],
    [
      'ACCOUNT_DISABLED',
      { accountError: new AppError(ErrorCode.ACCOUNT_DISABLED) },
    ],
    [
      'ITEM_UNAVAILABLE',
      { cart: cart({ issues: [{ code: 'ITEM_UNAVAILABLE', lineId: 'l1' }] }) },
    ],
    [
      'PRICE_CHANGED',
      {
        cart: cart({
          issues: [
            {
              code: 'PRICE_CHANGED',
              lineId: 'l1',
              oldUnitPrice: Money.of(97_000),
              newUnitPrice: Money.of(99_000),
            },
          ],
        }),
      },
    ],
    ['MIN_ORDER_NOT_MET', { cart: cart({ minOrderRemaining: Money.of(100) }) }],
    ['FULFILMENT_REQUIRED', { cart: cart({ fulfilment: null }) }],
    [
      'FULFILMENT_NOT_SUPPORTED',
      { cart: cart({ lines: [line('l1', { fulfilment: 'pickup' })] }) },
    ],
    ['ADDRESS_NOT_COVERED', { isCovered: false }],
    ['FULFILMENT_REQUIRED', { addressMissing: true }],
    [
      'DAY_NOT_AVAILABLE',
      { dayError: new AppError(ErrorCode.DAY_NOT_AVAILABLE) },
    ],
    ['DAY_FULL', { reserveError: new AppError(ErrorCode.DAY_FULL) }],
    [
      'PAYMENT_METHOD_NOT_AVAILABLE',
      { cod: { enabled: false, autoConfirm: false } },
    ],
  ] as const)('refuses with %s and places nothing', async (expected, setup) => {
    const { useCase, created, cleared } = build(setup);

    expect(await code(useCase.execute(USER, KEY, BODY))).toMatchObject({
      code: expected,
    });
    expect(created).toHaveLength(0);
    expect(cleared()).toBe(0);
  });

  it('names the failing lines of ITEM_UNAVAILABLE and the minimum of MIN_ORDER_NOT_MET', async () => {
    const unavailable = build({
      cart: cart({ issues: [{ code: 'ITEM_UNAVAILABLE', lineId: 'l1' }] }),
    });
    const minimum = build({
      cart: cart({ minOrderRemaining: Money.of(100) }),
    });

    expect(await code(unavailable.useCase.execute(USER, KEY, BODY))).toEqual({
      code: ErrorCode.ITEM_UNAVAILABLE,
      details: { lineIds: ['l1'] },
    });
    expect(await code(minimum.useCase.execute(USER, KEY, BODY))).toEqual({
      code: ErrorCode.MIN_ORDER_NOT_MET,
      details: { minOrderHalalas: 5_000, remainingHalalas: 100 },
    });
  });

  it.each(['mada', 'card', 'applepay', 'wallet'])(
    'refuses %s: only cash on delivery is offered',
    async (method) => {
      const { useCase } = build();

      expect(
        await code(useCase.execute(USER, KEY, { paymentMethod: method })),
      ).toEqual({
        code: ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE,
        details: { method },
      });
    },
  );

  it('refuses a wallet part while the wallet is off: FEATURE_DISABLED, not a balance of 0 (QA-8)', async () => {
    const { useCase } = build();

    expect(
      await code(
        useCase.execute(USER, KEY, { ...BODY, walletAmountHalalas: 100 }),
      ),
    ).toEqual({
      code: ErrorCode.FEATURE_DISABLED,
      details: { feature: 'wallet' },
    });
  });

  it('pays the whole total from the wallet and confirms the order at once', async () => {
    const { useCase, taken, transitioned } = build({
      walletBalance: Money.of(10_000),
    });

    await useCase.execute(USER, KEY, { paymentMethod: 'wallet' });

    expect(taken).toEqual([{ amount: 10_000, key: KEY }]);
    expect(transitioned).toEqual([
      {
        orderId: 'order-1',
        to: 'confirmed',
        actor: { type: 'system', id: null },
        note: undefined,
      },
    ]);
  });

  it('refuses the wallet method beyond the balance with WALLET_INSUFFICIENT', async () => {
    const { useCase } = build({ walletBalance: Money.of(9_999) });

    expect(
      await code(useCase.execute(USER, KEY, { paymentMethod: 'wallet' })),
    ).toEqual({
      code: ErrorCode.WALLET_INSUFFICIENT,
      details: { balanceHalalas: 9_999 },
    });
  });

  it('refuses a wallet part beside the wallet method', async () => {
    const { useCase, taken } = build({ walletBalance: Money.of(10_000) });

    expect(
      await code(
        useCase.execute(USER, KEY, {
          paymentMethod: 'wallet',
          walletAmountHalalas: 100,
        }),
      ),
    ).toEqual({
      code: ErrorCode.VALIDATION_FAILED,
      details: [
        {
          field: 'walletAmountHalalas',
          constraints: ['walletMethodTakesWholeTotal'],
        },
      ],
    });
    expect(taken).toEqual([]);
  });

  it('takes a wallet part beside cash on delivery, leaving the order for review', async () => {
    const { useCase, taken, transitioned } = build({
      walletBalance: Money.of(5_000),
    });

    await useCase.execute(USER, KEY, { ...BODY, walletAmountHalalas: 3_000 });

    expect(taken).toEqual([{ amount: 3_000, key: KEY }]);
    expect(transitioned).toEqual([]);
  });

  it('refuses a wallet part as large as the total: that is the wallet method', async () => {
    const { useCase, taken } = build({ walletBalance: Money.of(50_000) });

    expect(
      await code(
        useCase.execute(USER, KEY, { ...BODY, walletAmountHalalas: 10_000 }),
      ),
    ).toEqual({
      code: ErrorCode.VALIDATION_FAILED,
      details: [
        { field: 'walletAmountHalalas', constraints: ['lessThanTotal'] },
      ],
    });
    expect(taken).toEqual([]);
  });

  it('locks the user row before the cart row, and a disabled customer is refused before the cart is read, for pickup as for delivery', async () => {
    const ok = build();
    await ok.useCase.execute(USER, KEY, BODY);
    const pickup = build({
      accountError: new AppError(ErrorCode.ACCOUNT_DISABLED),
      cart: cart({
        deliveryFee: Money.zero(),
        fulfilment: {
          method: 'pickup',
          addressId: null,
          date: '2026-11-28',
          window: null,
          pickupPoint: null,
          slotId: null,
          slot: null,
        },
      }),
    });

    expect(ok.calls.slice(0, 2)).toEqual(['user', 'cart']);
    expect(await code(pickup.useCase.execute(USER, KEY, BODY))).toMatchObject({
      code: ErrorCode.ACCOUNT_DISABLED,
    });
    expect(pickup.calls).toEqual(['user']);
  });

  it('takes no capacity when a check before it refuses', async () => {
    const { useCase, reserved } = build({ isCovered: false });

    await code(useCase.execute(USER, KEY, BODY));

    expect(reserved).toHaveLength(0);
  });

  describe('the coupon (CRT-API-3)', () => {
    const withCoupon = cart({
      coupon: {
        code: 'JAZLA10',
        discount: Money.of(19_400),
        termsAt: new Date('2026-11-20T00:00:00.000Z'),
      },
      discount: Money.of(19_400),
      total: Money.of(177_100),
    });

    it('passes the discount and code into the order and records the use for the new order', async () => {
      const { useCase, created, redeemed, cleared } = build({
        cart: withCoupon,
      });

      await useCase.execute(USER, KEY, BODY);

      expect(created).toEqual([
        expect.objectContaining({
          discount: Money.of(19_400),
          couponCode: 'JAZLA10',
        }),
      ]);
      expect(redeemed).toEqual([
        {
          code: 'JAZLA10',
          userId: USER,
          orderId: 'order-1',
          discount: Money.of(19_400),
          termsAt: new Date('2026-11-20T00:00:00.000Z'),
        },
      ]);
      expect(cleared()).toBe(1);
    });

    it('records no use without a coupon', async () => {
      const { useCase, created, redeemed } = build();

      await useCase.execute(USER, KEY, BODY);

      expect(created).toEqual([
        expect.objectContaining({ discount: Money.zero(), couponCode: null }),
      ]);
      expect(redeemed).toEqual([]);
    });

    it('refuses a coupon that stopped applying with its code, after the minimum, before taking capacity', async () => {
      const { useCase, created, reserved } = build({
        cart: cart({
          couponRefusal: new AppError(ErrorCode.COUPON_EXPIRED),
        }),
      });

      expect(await code(useCase.execute(USER, KEY, BODY))).toEqual({
        code: ErrorCode.COUPON_EXPIRED,
        details: undefined,
      });
      expect(reserved).toEqual([]);
      expect(created).toEqual([]);
    });

    it('fails the placement when the use is refused under the lock (the transaction rolls the order back)', async () => {
      const { useCase, cleared } = build({
        cart: withCoupon,
        redeemError: new AppError(ErrorCode.COUPON_LIMIT_REACHED),
      });

      expect(await code(useCase.execute(USER, KEY, BODY))).toMatchObject({
        code: ErrorCode.COUPON_LIMIT_REACHED,
      });
      expect(cleared()).toBe(0);
    });
  });

  describe('loyalty points (LOY-API-1)', () => {
    const withCoupon = cart({
      coupon: {
        code: 'JAZLA10',
        discount: Money.of(19_400),
        termsAt: new Date('2026-11-20T00:00:00.000Z'),
      },
      discount: Money.of(19_400),
      total: Money.of(177_100),
    });

    it('prices the points on the items after the coupon, puts them in the order and records them against it', async () => {
      const { useCase, created, pointsPriced, pointsRedeemed, calls } = build({
        cart: withCoupon,
      });

      await useCase.execute(USER, KEY, { ...BODY, pointsToRedeem: 600 });

      expect(pointsPriced).toEqual([
        { userId: USER, points: 600, items: Money.of(174_600) },
      ]);
      expect(created).toEqual([
        expect.objectContaining({
          discount: Money.of(19_400),
          pointsDiscount: Money.of(600),
        }),
      ]);
      expect(pointsRedeemed).toEqual([
        { userId: USER, orderId: 'order-1', points: 600 },
      ]);
      expect(calls.indexOf('cart')).toBeLessThan(calls.indexOf('price points'));
    });

    it('touches no points when none are asked (0 or left out)', async () => {
      const { useCase, created, pointsPriced, pointsRedeemed } = build();

      await useCase.execute(USER, KEY, BODY);
      await useCase.execute(USER, 'another-key', {
        ...BODY,
        pointsToRedeem: 0,
      });

      expect(pointsPriced).toEqual([]);
      expect(pointsRedeemed).toEqual([]);
      expect(created).toEqual([
        expect.objectContaining({ pointsDiscount: Money.zero() }),
        expect.objectContaining({ pointsDiscount: Money.zero() }),
      ]);
    });

    it('makes no order when the points are refused', async () => {
      const { useCase, created, reserved, cleared } = build({
        pointsError: new AppError(ErrorCode.POINTS_REDEMPTION_OUT_OF_RANGE),
      });

      expect(
        await code(useCase.execute(USER, KEY, { ...BODY, pointsToRedeem: 1 })),
      ).toMatchObject({ code: ErrorCode.POINTS_REDEMPTION_OUT_OF_RANGE });
      expect(reserved).toEqual([]);
      expect(created).toEqual([]);
      expect(cleared()).toBe(0);
    });

    it('checks the COD cap against the total after the points', async () => {
      const capped = {
        enabled: true,
        autoConfirm: false,
        maxOrder: Money.of(196_000),
      };

      expect(
        await code(build({ cod: capped }).useCase.execute(USER, KEY, BODY)),
      ).toMatchObject({ code: ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE });
      const { useCase, created } = build({ cod: capped });
      await useCase.execute(USER, KEY, { ...BODY, pointsToRedeem: 500 });
      expect(created).toEqual([
        expect.objectContaining({ pointsDiscount: Money.of(500) }),
      ]);
    });

    it('checks the COD cap against the cash left after the wallet part', async () => {
      const capped = {
        enabled: true,
        autoConfirm: false,
        maxOrder: Money.of(196_000),
      };
      const over = build({ cod: capped, walletBalance: Money.of(1_000) });
      expect(
        await code(
          over.useCase.execute(USER, KEY, {
            ...BODY,
            walletAmountHalalas: 499,
          }),
        ),
      ).toMatchObject({ code: ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE });
      expect(over.taken).toEqual([]);

      const { useCase, taken } = build({
        cod: capped,
        walletBalance: Money.of(1_000),
      });
      await useCase.execute(USER, KEY, { ...BODY, walletAmountHalalas: 500 });
      expect(taken).toEqual([{ amount: 500, key: KEY }]);
    });
  });
});
