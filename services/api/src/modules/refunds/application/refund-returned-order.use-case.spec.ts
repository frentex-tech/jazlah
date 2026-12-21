import { Money } from '@common/money/money';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FakePaymentProvider } from '@integrations/payments/testing';
import type { Order } from '@modules/orders';
import {
  refundsTestKit,
  testOrder,
  testPayment,
} from './refunds-test-kit.fake';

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

/** A returned card order of 100,000 whose wallet part of 20,000 came back with the return. */
function setUp(order: Partial<Order> = {}) {
  const kit = refundsTestKit(new FakePaymentProvider(), replaying());
  kit.orders.set(
    'order-1',
    testOrder({
      status: 'returned',
      wallet: Money.of(20_000),
      walletRestored: Money.of(20_000),
      total: Money.of(120_000),
      ...order,
    }),
  );
  kit.payments.set('payment-1', testPayment());
  return kit;
}

const request = {
  orderId: 'order-1',
  actorId: 'admin-1',
  reason: 'رجع الطلب بعد تعذّر التوصيل',
  refundTo: 'card',
  amount: null,
  idempotencyKey: 'key-1',
} as const;

describe('RefundReturnedOrderUseCase', () => {
  it('refunds what the card paid to the card, audited, and nothing more from the wallet part', async () => {
    const kit = setUp();
    const { order, refunds } = await kit.refundReturned.execute(request);
    expect(order.status).toBe('returned');
    expect(
      refunds.map((r) => [r.destination, r.amount.halalas, r.status]),
    ).toEqual([['original', 100_000, 'pending']]);
    expect(kit.audit.rows).toEqual([
      expect.objectContaining({
        action: 'refunds.refund.created',
        actorId: 'admin-1',
      }),
    ]);
  });

  it('refunds part of the card payment', async () => {
    const kit = setUp();
    const { refunds } = await kit.refundReturned.execute({
      ...request,
      amount: Money.of(30_000),
    });
    expect(refunds.map((r) => [r.destination, r.amount.halalas])).toEqual([
      ['original', 30_000],
    ]);
  });

  it('refuses more than can still be refunded', async () => {
    const kit = setUp();
    await expect(
      kit.refundReturned.execute({ ...request, amount: Money.of(100_001) }),
    ).rejects.toMatchObject({
      code: ErrorCode.REFUND_EXCEEDS_PAID,
      details: { refundableHalalas: 100_000 },
    });
    await kit.refundReturned.execute({ ...request, idempotencyKey: 'key-2' });
    await expect(
      kit.refundReturned.execute({
        ...request,
        amount: Money.of(1),
        idempotencyKey: 'key-3',
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.REFUND_EXCEEDS_PAID,
      details: { refundableHalalas: 0 },
    });
  });

  it('refuses all of nothing once everything was refunded', async () => {
    const kit = setUp();
    await kit.refundReturned.execute(request);
    await expect(
      kit.refundReturned.execute({ ...request, idempotencyKey: 'key-2' }),
    ).rejects.toMatchObject({
      code: ErrorCode.REFUND_EXCEEDS_PAID,
      details: { refundableHalalas: 0 },
    });
  });

  it('answers a retry with the first result and refunds once; another body is IDEMPOTENCY_KEY_REUSED', async () => {
    const kit = setUp();
    await kit.refundReturned.execute(request);
    const again = await kit.refundReturned.execute(request);
    expect(again.refunds).toHaveLength(1);
    await expect(
      kit.refundReturned.execute({ ...request, refundTo: 'wallet' }),
    ).rejects.toMatchObject({ code: ErrorCode.IDEMPOTENCY_KEY_REUSED });
  });

  it('refunds the rest of a cancelled order, then refuses it once nothing is left (QA G-2)', async () => {
    const kit = setUp({
      status: 'cancelled',
      wallet: Money.zero(),
      walletRestored: Money.zero(),
      total: Money.of(100_000),
    });
    const { refunds } = await kit.refundReturned.execute({
      ...request,
      amount: Money.of(40_000),
    });
    expect(refunds.map((r) => [r.destination, r.amount.halalas])).toEqual([
      ['original', 40_000],
    ]);
    await kit.refundReturned.execute({ ...request, idempotencyKey: 'key-2' });
    await expect(
      kit.refundReturned.execute({ ...request, idempotencyKey: 'key-3' }),
    ).rejects.toMatchObject({
      code: ErrorCode.ORDER_NOT_RETURNED,
      details: { status: 'cancelled' },
    });
    expect(kit.refunds.rows.map((r) => r.amount.halalas)).toEqual([
      40_000, 60_000,
    ]);
  });

  it('refuses an order that is not returned', async () => {
    const kit = setUp({ status: 'delivered' });
    await expect(kit.refundReturned.execute(request)).rejects.toMatchObject({
      code: ErrorCode.ORDER_NOT_RETURNED,
      details: { status: 'delivered' },
    });
    expect(kit.refunds.rows).toEqual([]);
  });
});
