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

async function setUp(
  idempotency?: ReturnType<typeof replaying>,
  refundHalalas = 100_000,
) {
  const provider = new FakePaymentProvider();
  await provider.createIntent({
    paymentId: 'payment-1',
    amount: Money.of(100_000),
    returnUrl: 'http://localhost/return',
    callbackUrl: 'http://localhost/v1/webhooks/payments/fake',
    lang: 'ar',
  });
  provider.resolve('payment-1', 'captured');
  provider.calls.length = 0;
  const kit = refundsTestKit(provider, idempotency);
  kit.orders.set('order-1', testOrder());
  kit.payments.set('payment-1', testPayment());
  await kit.refundOrder.execute({
    orderId: 'order-1',
    amount: Money.of(refundHalalas),
    destination: 'card',
    reason: 'changed_mind',
    actorId: null,
    idempotencyKey: 'cancel:order-1:card',
  });
  return { kit, provider };
}

describe('SendCardRefundsUseCase', () => {
  it('refunds through the provider that took the payment, once, and notifies the customer', async () => {
    const { kit, provider } = await setUp();
    expect(await kit.send.execute(50)).toBe(1);
    expect(await kit.send.execute(50)).toBe(0);
    expect(provider.calls).toEqual([
      { operation: 'refund', paymentId: 'payment-1' },
    ]);
    expect(kit.refunds.rows[0]?.status).toBe('succeeded');
    expect(kit.paymentLedger).toEqual([
      {
        paymentId: 'payment-1',
        orderRefundId: kit.refunds.rows[0]?.id,
        amountHalalas: 100_000,
      },
    ]);
    expect(kit.outbox).toEqual([
      {
        key: `order-refund:${kit.refunds.rows[0]?.id}`,
        payload: {
          userId: 'user-1',
          orderId: 'order-1',
          kind: 'refund_completed',
        },
      },
      {
        key: `finance-refund:${kit.refunds.rows[0]?.id}`,
        payload: {
          refundId: kit.refunds.rows[0]?.id,
          orderId: 'order-1',
          amountHalalas: '100000',
          reason: 'changed_mind',
        },
      },
      {
        key: `loyalty-refund:${kit.refunds.rows[0]?.id}`,
        payload: {
          userId: 'user-1',
          orderId: 'order-1',
          status: 'refunded',
          refundId: kit.refunds.rows[0]?.id,
        },
      },
    ]);
  });

  it('keeps a refund the provider fails pending for the next pass, audits it once, and fails the pass', async () => {
    const { kit, provider } = await setUp(replaying());
    provider.failRefund = true;
    await expect(kit.send.execute(50)).rejects.toBeInstanceOf(AggregateError);
    await expect(kit.send.execute(50)).rejects.toBeInstanceOf(AggregateError);
    expect(kit.refunds.rows[0]?.status).toBe('pending');
    expect(kit.audit.rows).toEqual([
      expect.objectContaining({
        actorId: null,
        action: 'refunds.card_refund.refused',
        entityId: 'order-1',
        metadata: expect.objectContaining({
          refundId: kit.refunds.rows[0]?.id,
        }) as unknown,
      }),
    ]);
    expect(kit.outbox).toEqual([]);
    provider.failRefund = false;
    expect(await kit.send.execute(50)).toBe(1);
    expect(kit.refunds.rows[0]?.status).toBe('succeeded');
  });

  it('refunds part of a payment, as Geidea does, and allows a second partial refund up to the captured amount', async () => {
    const { kit } = await setUp(undefined, 12_345);
    expect(await kit.send.execute(50)).toBe(1);
    expect(kit.refunds.rows[0]?.status).toBe('succeeded');
    expect(kit.outbox[1]?.payload).toMatchObject({ amountHalalas: '12345' });

    await kit.refundOrder.execute({
      orderId: 'order-1',
      amount: Money.of(20_000),
      destination: 'card',
      reason: 'missing_item',
      actorId: 'admin-1',
      idempotencyKey: 'partial:order-1:2',
    });
    expect(await kit.send.execute(50)).toBe(1);
    expect(await kit.send.execute(50)).toBe(0);
    expect(kit.paymentLedger).toEqual([
      {
        paymentId: 'payment-1',
        orderRefundId: kit.refunds.rows[0]?.id,
        amountHalalas: 12_345,
      },
      {
        paymentId: 'payment-1',
        orderRefundId: kit.refunds.rows[1]?.id,
        amountHalalas: 20_000,
      },
    ]);

    await expect(
      kit.refundOrder.execute({
        orderId: 'order-1',
        amount: Money.of(70_000),
        destination: 'card',
        reason: 'over_refund',
        actorId: 'admin-1',
        idempotencyKey: 'partial:order-1:3',
      }),
    ).rejects.toMatchObject({
      code: 'REFUND_EXCEEDS_PAID',
      details: { refundableHalalas: 67_655 },
    });
  });

  it('marks a refund failed for good when the provider no longer knows the payment, without failing the pass', async () => {
    const { kit } = await setUp(replaying());
    // A restart lost the fake's sessions: the provider the kit uses knows no payment.
    const restarted = refundsTestKit(new FakePaymentProvider(), replaying());
    restarted.orders.set('order-1', testOrder());
    restarted.payments.set('payment-1', testPayment());
    restarted.refunds.rows = kit.refunds.rows;

    expect(await restarted.send.execute(50)).toBe(1);
    expect(await restarted.send.execute(50)).toBe(0);
    expect(restarted.refunds.rows[0]?.status).toBe('failed');
    expect(restarted.outbox).toEqual([]);
    expect(restarted.audit.rows).toEqual([
      expect.objectContaining({
        action: 'refunds.card_refund.failed',
        entityId: 'order-1',
        metadata: {
          refundId: restarted.refunds.rows[0]?.id,
          amountHalalas: 100_000,
          code: 'PAYMENT_NOT_REFUNDABLE',
        },
      }),
    ]);
  });
});
