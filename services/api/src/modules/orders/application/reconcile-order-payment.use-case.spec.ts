import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { PaymentsConfig } from '@config/payments-config.type';
import {
  PaymentProviderService,
  type PaymentProvider,
  type ProviderStatus,
} from '@integrations/payments';
import { FakePaymentProvider } from '@integrations/payments/testing';
import type { PaymentAttempt } from '@modules/payments';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { ReconcileOrderPaymentUseCase } from './reconcile-order-payment.use-case';

const PLACED = new Date('2026-12-01T08:00:00Z');
const PAYMENT_ID = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';

/** A provider that must not be called: the attempt belongs to another one. */
const untouchable: PaymentProvider = {
  name: 'geidea',
  createIntent: () => Promise.reject(new Error('geidea createIntent')),
  getStatus: () => Promise.reject(new Error('geidea getStatus')),
  refund: () => Promise.reject(new Error('geidea refund')),
  verifyWebhook: () => false,
  parseWebhook: () => {
    throw new Error('geidea parseWebhook');
  },
};

async function setUp() {
  const orders = new InMemoryOrderRepository();
  const placed = await placeTestOrder(orders, {
    number: 'JZ-261201-0001',
    status: 'pending_payment',
    paymentMethod: 'card',
    at: PLACED,
  });
  const order = { ...placed, expiresAt: new Date('2026-12-01T08:15:00Z') };
  orders.saved[0] = order;
  const fake = new FakePaymentProvider();
  const intent = await fake.createIntent({
    paymentId: PAYMENT_ID,
    amount: Money.of(1999),
    returnUrl: 'http://localhost/return',
    callbackUrl: 'http://localhost/v1/webhooks/payments/fake',
    lang: 'ar',
  });
  fake.calls.length = 0;
  const payment: PaymentAttempt = {
    id: PAYMENT_ID,
    orderId: order.id,
    charityContributionId: null,
    provider: 'fake',
    method: 'card',
    amount: Money.of(1999),
    status: 'initiated',
    providerRef: intent.providerRef,
    redirectUrl: intent.redirectUrl,
    createdAt: PLACED,
  };
  const config: PaymentsConfig = {
    activeProvider: 'fake',
    deploymentEnv: 'development',
    publicBaseUrl: 'http://localhost',
  };
  const clock = new FixedClock(new Date('2026-12-01T08:01:00Z'));
  const applied: ProviderStatus[] = [];
  const expired: string[] = [];
  const useCase = new ReconcileOrderPaymentUseCase(
    orders,
    { latest: () => Promise.resolve(payment) },
    clock,
    {
      execute: (id) => {
        expired.push(id);
        return Promise.resolve(null);
      },
    },
    new PaymentProviderService(config, [untouchable, fake]),
    {
      execute: (_attempt, status) => {
        applied.push(status);
        return Promise.resolve();
      },
    },
  );
  return { useCase, order, fake, config, clock, applied, expired };
}

describe('ReconcileOrderPaymentUseCase', () => {
  it('asks the provider recorded on the attempt after the active provider changed', async () => {
    const { useCase, order, fake, config, applied } = await setUp();
    config.activeProvider = 'geidea';
    await expect(useCase.execute(order)).resolves.toMatchObject({
      checkedPaymentId: PAYMENT_ID,
    });
    expect(fake.calls.map(({ operation }) => operation)).toEqual(['status']);
    expect(applied).toHaveLength(1);
  });

  it('asks the provider at most once per attempt every 10 seconds', async () => {
    const { useCase, order, fake, clock } = await setUp();
    await useCase.execute(order);
    clock.set(new Date('2026-12-01T08:01:09.999Z'));
    await expect(useCase.execute(order)).resolves.toMatchObject({
      checkedPaymentId: null,
      pendingPaymentId: PAYMENT_ID,
    });
    expect(fake.calls).toHaveLength(1);
    clock.set(new Date('2026-12-01T08:01:10Z'));
    await useCase.execute(order);
    expect(fake.calls).toHaveLength(2);
  });

  it('keeps the attempt open when the provider is unavailable', async () => {
    const { useCase, order, fake, applied } = await setUp();
    fake.failStatus = true;
    await expect(useCase.execute(order)).resolves.toMatchObject({
      checkedPaymentId: null,
    });
    expect(applied).toEqual([]);
  });

  it('expires an order past its deadline without asking the provider', async () => {
    const { useCase, order, fake, clock, expired } = await setUp();
    clock.set(new Date('2026-12-01T08:15:00.001Z'));
    await useCase.execute(order);
    expect(expired).toEqual([order.id]);
    expect(fake.calls).toEqual([]);
  });
});
