import { ErrorCode } from '@common/errors/error-code.enum';
import { linkedAnimal } from '../domain/fakes/linked-animal.fake';
import { OCCASION_KIT, occasionTestKit } from './occasion-test-kit.fake';
import { PayOccasionUseCase } from './pay-occasion.use-case';
import type { PayOccasionCommand } from './pay-occasion-command.type';

/** Replays the first result of a key, as `IdempotencyRunner` does. */
function replaying() {
  const outcomes = new Map<string, unknown>();
  return {
    stored: <T>(op: string, key: string) =>
      Promise.resolve((outcomes.get(`${op}:${key}`) as T | undefined) ?? null),
    runOnce: async <T>(op: string, key: string, work: () => Promise<T>) => {
      const id = `${op}:${key}`;
      if (outcomes.has(id)) return outcomes.get(id) as T;
      const result = await work();
      outcomes.set(id, result);
      return result;
    },
  };
}

function setUp() {
  const idempotency = replaying();
  const kit = occasionTestKit(idempotency);
  const useCase = new PayOccasionUseCase(
    kit.requests,
    kit.settings,
    kit.bookings,
    kit.orders,
    kit.desk,
    kit.payments,
    kit.operations,
    kit.pickupPoints,
    kit.names,
    kit.transactions,
    idempotency,
    kit.clock,
    kit.linkedAnimals,
  );
  const command = (
    requestId: string,
    over: Partial<PayOccasionCommand> = {},
  ): PayOccasionCommand => ({
    userId: OCCASION_KIT.userId,
    requestId,
    idempotencyKey: 'key-1',
    part: 'deposit',
    method: 'mada',
    channel: 'app',
    locale: 'ar',
    ...over,
  });
  return { ...kit, useCase, command };
}

describe('PayOccasionUseCase', () => {
  it('holds the day, places the order and starts Ex A’s deposit of 90,750 with the provider’s page', async () => {
    const { useCase, seed, command, bookings, desk, payments, requests } =
      setUp();
    const request = await seed({ status: 'accepted' });
    const view = await useCase.execute(command(request.id));
    expect(bookings.booked.get('2027-01-14')).toBe(2);
    expect(desk.placed).toEqual([{ requestId: request.id, method: 'mada' }]);
    expect(payments.started[0]?.amount.halalas).toBe(90_750);
    expect(payments.started[0]?.orderId).toBe('order-1');
    expect(view.payment).toMatchObject({
      part: 'deposit',
      status: 'initiated',
    });
    expect(view.nextAction).toMatchObject({ type: 'redirect' });
    expect(view.occasion.request.orderId).toBe('order-1');
    expect(requests.locks).toContain(request.id);
  });

  it('answers a repeat of the same key with the same payment, charging once', async () => {
    const { useCase, seed, command, payments, desk } = setUp();
    const request = await seed({ status: 'accepted' });
    const first = await useCase.execute(command(request.id));
    const again = await useCase.execute(command(request.id));
    expect(again.payment.id).toBe(first.payment.id);
    expect(again.nextAction).toEqual(first.nextAction);
    expect(payments.started).toHaveLength(1);
    expect(desk.placed).toHaveLength(1);
    // The repeat asks the provider nothing before answering (OCC-50).
    expect(payments.settled).toEqual([]);
  });

  it('pays the full 302,500 in one go', async () => {
    const { useCase, seed, command, payments } = setUp();
    const request = await seed({ status: 'accepted' });
    await useCase.execute(command(request.id, { part: 'full' }));
    expect(payments.started[0]?.amount.halalas).toBe(302_500);
  });

  it('reuses the order for the balance of 211,750, locking the order before the request', async () => {
    const {
      useCase,
      seed,
      command,
      payments,
      desk,
      orders,
      bookings,
      requests,
    } = setUp();
    const request = await seed({ status: 'accepted' });
    const deposit = await useCase.execute(command(request.id));
    payments.capture(deposit.payment.id);
    const stored = await useCase.execute(command(request.id)); // replay
    expect(stored.payment.id).toBe(deposit.payment.id);
    // the capture moves the request on (ApplyOccasionPaymentCaptureUseCase)
    await requests.save(
      { ...stored.occasion.request, status: 'deposit_paid' },
      [],
    );
    await useCase.execute(
      command(request.id, { part: 'balance', idempotencyKey: 'key-2' }),
    );
    expect(payments.started.at(-1)?.amount.halalas).toBe(211_750);
    expect(payments.started.at(-1)?.orderId).toBe('order-1');
    expect(desk.placed).toHaveLength(1);
    expect(bookings.booked.get('2027-01-14')).toBe(2);
    expect(orders.locks).toContain('order-1');
  });

  it('cancels an unpaid attempt the provider was asked about at once: a new key starts a new attempt, whatever the method or part (#959)', async () => {
    const { useCase, seed, command, payments, orders } = setUp();
    const request = await seed({ status: 'accepted' });
    const first = await useCase.execute(command(request.id));
    // The customer left the provider's page: the same part and method gets a new attempt.
    const again = await useCase.execute(
      command(request.id, { idempotencyKey: 'key-2' }),
    );
    expect(again.payment.id).not.toBe(first.payment.id);
    expect(again.nextAction).toMatchObject({ type: 'redirect' });
    const card = await useCase.execute(
      command(request.id, { idempotencyKey: 'key-3', method: 'card' }),
    );
    const full = await useCase.execute(
      command(request.id, { idempotencyKey: 'key-4', part: 'full' }),
    );
    expect(full.payment).toMatchObject({ part: 'full', status: 'initiated' });
    const state = await orders.stateOf('order-1');
    expect(
      Object.fromEntries(state.payments.map((p) => [p.id, p.status])),
    ).toEqual({
      [first.payment.id]: 'cancelled',
      [again.payment.id]: 'cancelled',
      [card.payment.id]: 'cancelled',
      [full.payment.id]: 'initiated',
    });
    expect(payments.settled).toEqual([
      first.payment.id,
      again.payment.id,
      card.payment.id,
    ]);
  });

  it('reuses an attempt under 10 minutes old the provider could not be asked about for the same part and method, else PAYMENT_IN_PROGRESS', async () => {
    const { useCase, seed, command, payments } = setUp();
    const request = await seed({ status: 'accepted' });
    const first = await useCase.execute(command(request.id));
    payments.providerDown = true;
    const again = await useCase.execute(
      command(request.id, { idempotencyKey: 'key-2' }),
    );
    expect(again.payment.id).toBe(first.payment.id);
    for (const over of [{ method: 'card' as const }, { part: 'full' as const }])
      await expect(
        useCase.execute(
          command(request.id, {
            idempotencyKey: `key-${over.method ?? over.part}`,
            ...over,
          }),
        ),
      ).rejects.toMatchObject({
        code: 'PAYMENT_IN_PROGRESS',
        details: { paymentId: first.payment.id },
      });
    expect(payments.started).toHaveLength(1);
  });

  it('cancels an attempt 10 minutes old once its provider was asked, and starts the new one', async () => {
    const { useCase, seed, command, clock, payments, orders } = setUp();
    const request = await seed({ status: 'accepted' });
    const first = await useCase.execute(command(request.id));
    clock.set(new Date('2027-01-04T09:10:00Z'));
    const full = await useCase.execute(
      command(request.id, { idempotencyKey: 'key-2', part: 'full' }),
    );
    expect(full.payment).toMatchObject({ part: 'full', status: 'initiated' });
    expect(payments.started.map((p) => p.amount.halalas)).toEqual([
      90_750, 302_500,
    ]);
    const state = await orders.stateOf('order-1');
    expect(state.payments.find((p) => p.id === first.payment.id)?.status).toBe(
      'cancelled',
    );
  });

  it('keeps a stale attempt the provider could not be asked about: PAYMENT_IN_PROGRESS', async () => {
    const { useCase, seed, command, clock, payments } = setUp();
    const request = await seed({ status: 'accepted' });
    const first = await useCase.execute(command(request.id));
    clock.set(new Date('2027-01-04T09:30:00Z'));
    payments.providerDown = true;
    await expect(
      useCase.execute(command(request.id, { idempotencyKey: 'key-2' })),
    ).rejects.toMatchObject({
      code: 'PAYMENT_IN_PROGRESS',
      details: { paymentId: first.payment.id },
    });
  });

  it('asks the provider first: a balance it says failed lets a new one start at once', async () => {
    const { useCase, seed, command, clock, payments, requests } = setUp();
    const request = await seed({ status: 'accepted' });
    const deposit = await useCase.execute(command(request.id));
    payments.capture(deposit.payment.id);
    const paid = await requests.findForAdmin(request.id);
    if (paid === null) throw new Error('missing');
    await requests.save({ ...paid, status: 'deposit_paid' }, []);
    const balance = await useCase.execute(
      command(request.id, { idempotencyKey: 'key-2', part: 'balance' }),
    );
    clock.set(new Date('2027-01-04T09:20:00Z'));
    payments.providerSays.set(balance.payment.id, 'failed');
    await useCase.execute(
      command(request.id, { idempotencyKey: 'key-3', part: 'balance' }),
    );
    expect(payments.settled).toContain(balance.payment.id);
    expect(payments.started.map((p) => p.part)).toEqual([
      'deposit',
      'balance',
      'balance',
    ]);
  });

  it('refuses a payment on an order cancelled meanwhile with OCCASION_ACTION_NOT_ALLOWED', async () => {
    const { useCase, seed, command, orders } = setUp();
    const request = await seed({ status: 'accepted', orderId: 'order-9' });
    orders.states.set('order-9', {
      id: 'order-9',
      number: 'JZ-270104-0009',
      status: 'cancelled',
      payments: [],
      refunds: [],
    });
    await expect(useCase.execute(command(request.id))).rejects.toMatchObject({
      code: 'OCCASION_ACTION_NOT_ALLOWED',
      details: { status: 'accepted', action: 'pay_deposit' },
    });
  });

  it('refuses DAY_FULL when the day has no room for its carcasses, charging nothing', async () => {
    const { useCase, seed, command, bookings, desk, payments } = setUp();
    const request = await seed({ status: 'accepted' });
    bookings.booked.set('2027-01-14', 19);
    await expect(useCase.execute(command(request.id))).rejects.toMatchObject({
      code: 'DAY_FULL',
    });
    expect(bookings.booked.get('2027-01-14')).toBe(19);
    expect(desk.placed).toEqual([]);
    expect(payments.started).toEqual([]);
  });

  it('refuses OCCASION_QUOTE_EXPIRED after the quote ran out, and ACTION_NOT_ALLOWED for a quoted request', async () => {
    const { useCase, seed, command, clock } = setUp();
    const quoted = await seed();
    await expect(useCase.execute(command(quoted.id))).rejects.toMatchObject({
      code: 'OCCASION_ACTION_NOT_ALLOWED',
      details: { action: 'pay_deposit' },
    });
    const accepted = await seed({ status: 'accepted' });
    clock.set(new Date('2027-01-06T09:00:00Z'));
    await expect(
      useCase.execute(command(accepted.id, { idempotencyKey: 'key-2' })),
    ).rejects.toMatchObject({ code: 'OCCASION_QUOTE_EXPIRED' });
  });

  it('refuses PAYMENT_METHOD_NOT_AVAILABLE without a provider, and NOT_FOUND for another customer', async () => {
    const { useCase, seed, command, payments } = setUp();
    const request = await seed({ status: 'accepted' });
    await expect(
      useCase.execute(
        command(request.id, { userId: OCCASION_KIT.otherUserId }),
      ),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    payments.available = false;
    await expect(
      useCase.execute(command(request.id, { idempotencyKey: 'key-2' })),
    ).rejects.toMatchObject({
      code: 'PAYMENT_METHOD_NOT_AVAILABLE',
      details: { method: 'mada' },
    });
  });
});

describe('PayOccasionUseCase with a linked animal (animals.md §4.4)', () => {
  it('charges the deposit less the animal’s deposit and credit, and the order carries the animal', async () => {
    const { useCase, seed, command, payments, desk, linkedAnimals } = setUp();
    const request = await seed({ status: 'accepted' });
    linkedAnimals.animals.set(request.id, linkedAnimal(50_000, 5_000));
    await useCase.execute(command(request.id));
    expect(payments.started[0]?.amount.halalas).toBe(90_750 - 55_000);
    expect(desk.placed[0]).toMatchObject({ animalId: 'animal-1' });
  });

  it('charges the full price less the prepaid amount', async () => {
    const { useCase, seed, command, payments, linkedAnimals } = setUp();
    const request = await seed({ status: 'accepted' });
    linkedAnimals.animals.set(request.id, linkedAnimal(50_000, 5_000));
    await useCase.execute(command(request.id, { part: 'full' }));
    expect(payments.started[0]?.amount.halalas).toBe(302_500 - 55_000);
  });

  it('refuses a deposit the animal already covers', async () => {
    const { useCase, seed, command, payments, linkedAnimals } = setUp();
    const request = await seed({ status: 'accepted' });
    linkedAnimals.animals.set(request.id, linkedAnimal(90_000, 750));
    await expect(useCase.execute(command(request.id))).rejects.toMatchObject({
      code: ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
      details: { action: 'pay_deposit' },
    });
    expect(payments.started).toEqual([]);
  });
});
