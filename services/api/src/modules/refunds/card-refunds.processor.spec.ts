import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
import type { Job } from 'bullmq';
import {
  refundsTestKit,
  testOrder,
  testPayment,
} from './application/refunds-test-kit.fake';
import { CardRefundsProcessor } from './card-refunds.processor';

it('sends a pending card refund once when the job runs twice', async () => {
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
  const processor = new CardRefundsProcessor(kit.send);
  await processor.process({ name: 'send-card-refunds' } as Job<
    unknown,
    number
  >);
  await processor.process({ name: 'send-card-refunds' } as Job<
    unknown,
    number
  >);
  expect(provider.calls).toEqual([
    { operation: 'refund', paymentId: 'payment-1' },
  ]);
  // The customer's notice, finance's entry and loyalty's, once.
  expect(kit.outbox).toHaveLength(3);
});
