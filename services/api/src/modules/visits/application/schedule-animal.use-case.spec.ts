import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { priceOrder, type NewOrder, type Order } from '@modules/orders';
import {
  animalScheduleKit,
  choice,
  DATE,
} from './animal-schedule-test-kit.fake';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import { KIT, seedAnimal } from './reserved-animals-test-kit.fake';
import type { ScheduleAnimalCommand } from './schedule-animal-command.type';
import { ScheduleAnimalUseCase } from './schedule-animal.use-case';

/** Replays the first result of a key and refuses another fingerprint, as `IdempotencyRunner` does. */
function replaying(): Pick<IdempotencyRunner, 'runOnce'> {
  const outcomes = new Map<string, { value: unknown; fingerprint?: string }>();
  return {
    runOnce: async <T>(
      op: string,
      key: string,
      work: () => Promise<T>,
      fingerprint?: string,
    ) => {
      const stored = outcomes.get(`${op}:${key}`);
      if (stored !== undefined) {
        if (stored.fingerprint !== fingerprint)
          throw new AppError(ErrorCode.IDEMPOTENCY_KEY_REUSED);
        return stored.value as T;
      }
      const value = await work();
      outcomes.set(`${op}:${key}`, { value, fingerprint });
      return value;
    },
  };
}

function setup(options: { profileName?: string | null } = {}) {
  const kit = animalScheduleKit();
  const created: NewOrder[] = [];
  const orders = new Map<string, Order>();
  const reserved: unknown[] = [];
  const payments: { amount: number; method: string }[] = [];
  const taken: number[] = [];
  const transitioned: string[] = [];
  const released: string[] = [];
  let reserveError: AppError | null = null;
  const schedule = new ScheduleAnimalUseCase(
    kit.transactions,
    replaying(),
    kit.checkoutSettings,
    {
      lockAccount: () => Promise.resolve({ phone: '+966500000001' }),
      profileOf: () =>
        Promise.resolve({
          fullName:
            options.profileName === undefined
              ? 'Test Customer'
              : options.profileName,
          email: null,
          preferredLanguage: 'ar',
          isComplete: options.profileName !== null,
        }),
    },
    kit.animals,
    kit.pricer,
    kit.scheduling,
    {
      reserve: (request) => {
        reserved.push(request);
        return reserveError === null
          ? Promise.resolve()
          : Promise.reject(reserveError);
      },
    },
    { execute: () => Promise.resolve() },
    {
      storeOf: () =>
        Promise.resolve({
          id: KIT.vendor,
          name: { ar: 'مزرعة', en: 'Farm' },
          city: 'Riyadh',
          location: null,
          contactPhone: '+966500000002',
          logoUrl: null,
        }),
      commissionBasisPointsOf: () => Promise.resolve(1250),
    },
    {
      execute: (request) => {
        created.push(request);
        const pricing = priceOrder(
          request.lines,
          request.deliveryFee,
          request.discount,
          request.pointsDiscount,
          request.serviceFee,
          request.deposit,
          request.visitFeeCredit,
        );
        // a unit test's partial double: the use case reads these fields
        const order = {
          id: `order-${created.length}`,
          userId: request.userId,
          total: pricing.total,
          wallet: Money.zero(),
          walletRestored: Money.zero(),
          createdAt: KIT.now,
          status: pricing.total.halalas === 0 ? 'new' : 'pending_payment',
        } as Order;
        orders.set(order.id, order);
        return Promise.resolve(order);
      },
    },
    {
      execute: (orderId, to) => {
        transitioned.push(`${orderId}:${to}`);
        return Promise.resolve({ id: orderId } as Order);
      },
    },
    {
      execute: (_user, id) => {
        const order = orders.get(id);
        return order === undefined
          ? Promise.reject(new AppError(ErrorCode.NOT_FOUND))
          : Promise.resolve(order);
      },
    },
    kit.provider,
    {
      create: (draft) => {
        payments.push({ amount: draft.amount.halalas, method: draft.method });
        return Promise.resolve({ id: `payment-${payments.length}` } as never);
      },
    },
    {
      execute: (order, amount) => {
        taken.push(amount.halalas);
        return Promise.resolve({ ...order, wallet: order.wallet.add(amount) });
      },
    },
    kit.checkoutWallet,
    kit.clock,
    {
      execute: (animals) => {
        released.push(...animals.map((a) => a.id));
        return Promise.resolve(animals);
      },
    },
  );
  return {
    kit,
    schedule,
    released,
    created,
    reserved,
    payments,
    taken,
    transitioned,
    failReserve: (error: AppError) => {
      reserveError = error;
    },
  };
}

const command = (
  animalId: string,
  extra: Partial<ScheduleAnimalCommand> = {},
): ScheduleAnimalCommand => ({
  ...choice({ animalId }),
  idempotencyKey: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
  paymentMethod: 'mada',
  walletAmountHalalas: 0,
  channel: 'app',
  locale: 'ar',
  ...extra,
});

async function refusal(run: Promise<unknown>): Promise<AppError> {
  try {
    await run;
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    return error as AppError;
  }
  throw new Error('expected a refusal');
}

describe('ScheduleAnimalUseCase', () => {
  it('creates the §4.3 carcass order, takes one carcass and opens the payment of the rest', async () => {
    const t = setup();
    const animal = await t.kit.seedPaid();
    const order = await t.schedule.execute(command(animal.id));
    expect(order.total.halalas).toBe(159_000);
    expect(t.created).toHaveLength(1);
    const [request] = t.created;
    expect(request).toMatchObject({
      orderType: 'carcass',
      vendorId: KIT.vendor,
      reservedAnimalId: animal.id,
      carcasses: 1,
      fulfilmentDate: DATE,
      paymentMethod: 'mada',
      couponCode: null,
    });
    expect(request?.lines).toHaveLength(1);
    expect(request?.lines[0]?.quantity).toBe(1);
    expect(request?.lines[0]?.unitPrice.halalas).toBe(211_500);
    expect(request?.deposit?.halalas).toBe(50_000);
    expect(request?.visitFeeCredit?.halalas).toBe(5_000);
    expect(request?.discount.halalas).toBe(0);
    expect(request?.pointsDiscount.halalas).toBe(0);
    expect(t.reserved).toEqual([
      { vendorId: KIT.vendor, date: DATE, carcasses: 1 },
    ]);
    expect(t.payments).toEqual([{ amount: 159_000, method: 'mada' }]);
    const stored = await t.kit.animals.findById(animal.id);
    expect([stored?.status, stored?.orderId]).toEqual(['scheduled', order.id]);
    expect(t.kit.animals.orderHistory).toEqual([
      { animalId: animal.id, orderId: order.id },
    ]);
  });

  it('first releases the animal from an order past its payment window (#1089)', async () => {
    const t = setup();
    const animal = await t.kit.seedPaid();
    await t.schedule.execute(command(animal.id));
    expect(t.released).toEqual([animal.id]);
  });

  it('answers the same order for the same key, and IDEMPOTENCY_KEY_REUSED for another body', async () => {
    const t = setup();
    const animal = await t.kit.seedPaid();
    const first = await t.schedule.execute(command(animal.id));
    const again = await t.schedule.execute(command(animal.id));
    expect(again.id).toBe(first.id);
    expect(t.created).toHaveLength(1);
    const error = await refusal(
      t.schedule.execute(command(animal.id, { notes: 'other' })),
    );
    expect(error.code).toBe('IDEMPOTENCY_KEY_REUSED');
  });

  it('refuses a second key once scheduled (ANIMAL_STATUS_CONFLICT)', async () => {
    const t = setup();
    const animal = await t.kit.seedPaid();
    await t.schedule.execute(command(animal.id));
    const error = await refusal(
      t.schedule.execute(
        command(animal.id, {
          idempotencyKey: '9f1e8d2c-0000-4000-8000-000000000001',
        }),
      ),
    );
    expect(error.code).toBe('ANIMAL_STATUS_CONFLICT');
    expect(t.created).toHaveLength(1);
  });

  it('creates a fully prepaid order with no payment and confirms it at once (#1068)', async () => {
    const t = setup();
    const animal = await seedAnimal(
      t.kit.animals,
      (a) => ReservedAnimalStateMachine.depositCaptured(a, 'wallet', KIT.now),
      210_000,
    );
    const order = await t.schedule.execute(
      command(animal.id, {
        packaging: null,
        fulfilment: { method: 'pickup', addressId: null, date: DATE },
      }),
    );
    expect(order.total.halalas).toBe(0);
    expect(t.payments).toEqual([]);
    expect(t.taken).toEqual([]);
    expect(t.transitioned).toEqual([`${order.id}:confirmed`]);
  });

  it('takes a wallet total at once and confirms the order', async () => {
    const t = setup();
    t.kit.state.wallet = Money.of(200_000);
    const animal = await t.kit.seedPaid();
    const order = await t.schedule.execute(
      command(animal.id, { paymentMethod: 'wallet' }),
    );
    expect(t.taken).toEqual([159_000]);
    expect(t.payments).toEqual([]);
    expect(t.transitioned).toEqual([`${order.id}:confirmed`]);
  });

  it('takes a wallet part and pays the rest online', async () => {
    const t = setup();
    const animal = await t.kit.seedPaid();
    await t.schedule.execute(
      command(animal.id, { walletAmountHalalas: 9_000 }),
    );
    expect(t.taken).toEqual([9_000]);
    expect(t.payments).toEqual([{ amount: 150_000, method: 'mada' }]);
  });

  it('places COD when allowed and confirms it when auto-confirm is on', async () => {
    const t = setup();
    t.kit.state.cod = { ...t.kit.state.cod, autoConfirm: true };
    const animal = await t.kit.seedPaid();
    const order = await t.schedule.execute(
      command(animal.id, { paymentMethod: 'cod' }),
    );
    expect(t.payments).toEqual([]);
    expect(t.transitioned).toEqual([`${order.id}:confirmed`]);
  });

  it('refuses unavailable methods as place-order does', async () => {
    const cases: [
      (t: ReturnType<typeof setup>) => void,
      Partial<ScheduleAnimalCommand>,
      string,
    ][] = [
      [
        (t) => {
          t.kit.state.cod = { ...t.kit.state.cod, enabled: false };
        },
        { paymentMethod: 'cod' },
        'PAYMENT_METHOD_NOT_AVAILABLE',
      ],
      [
        (t) => {
          t.kit.state.cod = { ...t.kit.state.cod, maxOrder: Money.of(100) };
        },
        { paymentMethod: 'cod' },
        'PAYMENT_METHOD_NOT_AVAILABLE',
      ],
      [
        (t) => {
          t.kit.state.wallet = null;
        },
        { paymentMethod: 'wallet' },
        'PAYMENT_METHOD_NOT_AVAILABLE',
      ],
      [
        (t) => {
          t.kit.state.wallet = null;
        },
        { walletAmountHalalas: 1 },
        'FEATURE_DISABLED',
      ],
      [
        () => undefined,
        { paymentMethod: 'wallet', walletAmountHalalas: 1 },
        'VALIDATION_FAILED',
      ],
      [
        () => undefined,
        { paymentMethod: 'applepay' },
        'PAYMENT_METHOD_NOT_AVAILABLE',
      ],
    ];
    for (const [arrange, extra, code] of cases) {
      const t = setup();
      arrange(t);
      const animal = await t.kit.seedPaid();
      const error = await refusal(
        t.schedule.execute(command(animal.id, extra)),
      );
      expect(error.code).toBe(code);
      expect(t.created).toEqual([]);
      expect((await t.kit.animals.findById(animal.id))?.status).toBe(
        'deposit_paid',
      );
    }
  });

  it('refuses an online method while no provider is active', async () => {
    const t = setup();
    t.kit.provider.activeProvider = undefined;
    const animal = await t.kit.seedPaid();
    const error = await refusal(t.schedule.execute(command(animal.id)));
    expect(error.code).toBe('PAYMENT_METHOD_NOT_AVAILABLE');
  });

  it('is NOT_FOUND (animal) for another customer’s and ANIMAL_STATUS_CONFLICT while reserved', async () => {
    const t = setup();
    const paid = await t.kit.seedPaid();
    const error = await refusal(
      t.schedule.execute(command(paid.id, { userId: KIT.otherCustomer })),
    );
    expect([error.code, error.details]).toEqual([
      'NOT_FOUND',
      { resource: 'animal' },
    ]);
    const reserved = await seedAnimal(t.kit.animals);
    expect((await refusal(t.schedule.execute(command(reserved.id)))).code).toBe(
      'ANIMAL_STATUS_CONFLICT',
    );
  });

  it('is NOT_FOUND (address) for an address not the customer’s', async () => {
    const t = setup();
    const animal = await t.kit.seedPaid();
    const error = await refusal(
      t.schedule.execute(
        command(animal.id, {
          fulfilment: {
            method: 'delivery',
            addressId: 'f0f0f0f0-0000-4000-8000-000000000000',
            date: DATE,
          },
        }),
      ),
    );
    expect([error.code, error.details]).toEqual([
      'NOT_FOUND',
      { resource: 'address' },
    ]);
  });

  it('refuses a paused store, an incomplete profile, a full or closed day, and a lost last carcass', async () => {
    const paused = setup();
    paused.kit.checkoutSettings.pause = () =>
      Promise.resolve({ isPaused: true, messageAr: 'x', messageEn: 'x' });
    const a1 = await paused.kit.seedPaid();
    expect((await refusal(paused.schedule.execute(command(a1.id)))).code).toBe(
      'ORDERING_PAUSED',
    );

    const nameless = setup({ profileName: null });
    const a2 = await nameless.kit.seedPaid();
    expect(
      (await refusal(nameless.schedule.execute(command(a2.id)))).code,
    ).toBe('PROFILE_INCOMPLETE');

    for (const dayError of [
      new AppError(ErrorCode.DAY_FULL),
      new AppError(ErrorCode.DAY_NOT_AVAILABLE, {
        details: { reason: 'CLOSED' },
      }),
    ]) {
      const t = setup();
      t.kit.state.day = dayError;
      const a = await t.kit.seedPaid();
      expect((await refusal(t.schedule.execute(command(a.id)))).code).toBe(
        dayError.code,
      );
      expect(t.reserved).toEqual([]);
    }

    const race = setup();
    race.failReserve(new AppError(ErrorCode.DAY_FULL));
    const a3 = await race.kit.seedPaid();
    expect((await refusal(race.schedule.execute(command(a3.id)))).code).toBe(
      'DAY_FULL',
    );
    expect(race.created).toEqual([]);
  });

  it('refuses the catalog’s refusal of the choices', async () => {
    const t = setup();
    t.kit.state.refusals = ['OPTION_NOT_IN_PRODUCT'];
    const animal = await t.kit.seedPaid();
    expect((await refusal(t.schedule.execute(command(animal.id)))).code).toBe(
      'OPTION_NOT_IN_PRODUCT',
    );
  });
});
