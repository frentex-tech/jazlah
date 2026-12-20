import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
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

function setUp() {
  const kit = refundsTestKit(new FakePaymentProvider(), replaying());
  kit.orders.set(
    'order-1',
    testOrder({ wallet: Money.of(20_000), total: Money.of(120_000) }),
  );
  kit.payments.set('payment-1', testPayment());
  return kit;
}

const request = {
  orderId: 'order-1',
  reason: 'تأخر التوصيل',
  actorId: 'admin-1',
  idempotencyKey: 'complaint:1',
} as const;

describe('RefundOrderUseCase', () => {
  it('credits the wallet at once, under the refund as cause, audited for an admin', async () => {
    const kit = setUp();
    const result = await kit.refundOrder.execute({
      ...request,
      amount: Money.of(5_000),
      destination: 'wallet',
    });
    expect(result).toMatchObject({
      status: 'succeeded',
      amountHalalas: 5_000,
      destination: 'wallet',
    });
    expect(kit.movements).toEqual([
      expect.objectContaining({
        userId: 'user-1',
        kind: 'order_refund',
        amount: Money.of(5_000),
        referenceType: 'order_refund',
        referenceId: result.refundId,
        orderId: 'order-1',
        actorId: 'admin-1',
      }),
    ]);
    expect(kit.audit.rows).toEqual([
      expect.objectContaining({
        action: 'refunds.refund.created',
        entityId: 'order-1',
      }),
    ]);
    expect(kit.outbox).toEqual([
      {
        key: `finance-refund:${result.refundId}`,
        payload: {
          refundId: result.refundId,
          orderId: 'order-1',
          amountHalalas: '5000',
          reason: 'تأخر التوصيل',
        },
      },
      {
        key: `loyalty-refund:${result.refundId}`,
        payload: {
          userId: 'user-1',
          orderId: 'order-1',
          status: 'refunded',
          refundId: result.refundId,
        },
      },
    ]);
  });

  it('records a card refund pending on the captured payment and moves no wallet', async () => {
    const kit = setUp();
    const result = await kit.refundOrder.execute({
      ...request,
      actorId: null,
      amount: Money.of(100_000),
      destination: 'card',
    });
    expect(result).toMatchObject({
      status: 'pending',
      destination: 'original',
    });
    expect(kit.refunds.rows[0]).toMatchObject({
      paymentId: 'payment-1',
      status: 'pending',
    });
    expect(kit.movements).toEqual([]);
    expect(kit.audit.rows).toEqual([]);
    // Finance hears of it once the card refund succeeds.
    expect(kit.outbox).toEqual([]);
  });

  it('refuses more than can be refunded, to the card or in total', async () => {
    const kit = setUp();
    await expect(
      kit.refundOrder.execute({
        ...request,
        amount: Money.of(100_001),
        destination: 'card',
      }),
    ).rejects.toMatchObject({
      code: 'REFUND_EXCEEDS_PAID',
      details: { refundableHalalas: 100_000 },
    });
    await expect(
      kit.refundOrder.execute({
        ...request,
        amount: Money.of(120_001),
        destination: 'wallet',
      }),
    ).rejects.toMatchObject({
      code: 'REFUND_EXCEEDS_PAID',
      details: { refundableHalalas: 120_000 },
    });
    expect(kit.refunds.rows).toEqual([]);
  });

  it('refunds once per key: a repeat answers the first result', async () => {
    const kit = setUp();
    const refund = {
      ...request,
      amount: Money.of(5_000),
      destination: 'wallet',
    } as const;
    const first = await kit.refundOrder.execute(refund);
    expect(await kit.refundOrder.execute(refund)).toEqual(first);
    expect(kit.refunds.rows).toHaveLength(1);
    expect(kit.movements).toHaveLength(1);
  });

  it('rejects a zero amount as a programming error', () => {
    const kit = setUp();
    expect(() =>
      kit.refundOrder.execute({
        ...request,
        amount: Money.zero(),
        destination: 'wallet',
      }),
    ).toThrow(RangeError);
  });
});
