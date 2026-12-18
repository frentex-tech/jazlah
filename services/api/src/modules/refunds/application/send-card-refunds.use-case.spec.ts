import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
import {
  refundsTestKit,
  testOrder,
  testPayment,
} from './refunds-test-kit.fake';

async function setUp() {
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
  const kit = refundsTestKit(provider);
  kit.orders.set('order-1', testOrder());
  kit.payments.set('payment-1', testPayment());
  await kit.refundOrder.execute({
    orderId: 'order-1',
    amount: Money.of(100_000),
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
    expect(kit.outbox).toEqual([
      {
        key: `order-refund:${kit.refunds.rows[0]?.id}`,
        payload: {
          userId: 'user-1',
          orderId: 'order-1',
          kind: 'refund_completed',
        },
      },
    ]);
  });

  it('keeps a refund the provider fails pending for the next pass, and fails the pass', async () => {
    const { kit, provider } = await setUp();
    provider.failRefund = true;
    await expect(kit.send.execute(50)).rejects.toBeInstanceOf(AggregateError);
    expect(kit.refunds.rows[0]?.status).toBe('pending');
    expect(kit.outbox).toEqual([]);
    provider.failRefund = false;
    expect(await kit.send.execute(50)).toBe(1);
    expect(kit.refunds.rows[0]?.status).toBe('succeeded');
  });
});
