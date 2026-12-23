import { OCCASION_KIT, occasionTestKit } from './occasion-test-kit.fake';
import { PayOccasionUseCase } from './pay-occasion.use-case';
import type { PayOccasionCommand } from './pay-occasion-command.type';

/** Replays the first result of a key, as `IdempotencyRunner` does. */
function replaying() {
  const outcomes = new Map<string, unknown>();
  return {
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
  const kit = occasionTestKit(replaying());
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
    kit.idempotency,
    kit.clock,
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
    expect(payments.started).toHaveLength(1);
    expect(desk.placed).toHaveLength(1);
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

  it('refuses PAYMENT_IN_PROGRESS while an attempt of the part is under 10 minutes old, and allows it after', async () => {
    const { useCase, seed, command, clock, payments } = setUp();
    const request = await seed({ status: 'accepted' });
    await useCase.execute(command(request.id));
    await expect(
      useCase.execute(command(request.id, { idempotencyKey: 'key-2' })),
    ).rejects.toMatchObject({ code: 'PAYMENT_IN_PROGRESS' });
    clock.set(new Date('2027-01-04T09:10:00Z'));
    await useCase.execute(command(request.id, { idempotencyKey: 'key-3' }));
    expect(payments.started).toHaveLength(2);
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
