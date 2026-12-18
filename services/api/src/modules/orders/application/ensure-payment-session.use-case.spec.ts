import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { PaymentProviderService } from '@integrations/payments';
import { FakePaymentProvider } from '@integrations/payments/testing';
import type { PaymentAttempt } from '@modules/payments';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { EnsurePaymentSessionUseCase } from './ensure-payment-session.use-case';

describe('EnsurePaymentSessionUseCase', () => {
  it.each([undefined, 'en'] as const)(
    'keeps an ambiguous intent initiated and reuses the known provider session on retry (%s)',
    async (locale) => {
      const orders = new InMemoryOrderRepository();
      const now = new Date('2026-12-01T08:00:00Z');
      const order = await placeTestOrder(orders, {
        number: 'JZ-261201-0001',
        status: 'pending_payment',
        paymentMethod: 'card',
        at: now,
      });
      orders.saved[0] = {
        ...order,
        expiresAt: new Date('2026-12-01T08:15:00Z'),
      };
      let payment: PaymentAttempt = {
        id: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
        orderId: order.id,
        charityContributionId: null,
        provider: 'fake',
        ...(locale ? { webLocale: locale } : {}),
        method: 'card',
        amount: Money.of(1999),
        status: 'initiated',
        providerRef: null,
        redirectUrl: null,
        createdAt: now,
      };
      const config = {
        activeProvider: 'fake',
        deploymentEnv: 'development',
        publicBaseUrl: 'http://localhost',
      } as const;
      const fake = new FakePaymentProvider();
      const tx = { run: <T>(work: () => Promise<T>) => work() };
      const sessions = new EnsurePaymentSessionUseCase(
        orders,
        {
          lockForWrite: () => Promise.resolve(payment),
          storeIntent: (_id, providerRef, redirectUrl) => {
            payment = { ...payment, providerRef, redirectUrl };
            return Promise.resolve();
          },
        },
        config,
        new FixedClock(now),
        new PaymentProviderService(config, [fake]),
        tx,
      );
      await expect(
        sessions.execute(payment, 'ar', undefined, locale ? undefined : 'en'),
      ).rejects.toMatchObject({ code: 'PAYMENT_IN_PROGRESS' });
      fake.timeoutAfterCreate = true;
      await expect(
        sessions.execute(payment, 'ar', undefined, locale),
      ).resolves.toBeNull();
      expect(payment).toMatchObject({ status: 'initiated', redirectUrl: null });
      fake.timeoutAfterCreate = false;
      await expect(
        sessions.execute(payment, 'ar', undefined, locale),
      ).resolves.toMatchObject({
        type: 'redirect',
        returnUrl:
          'http://localhost/v1/webhooks/payments/fake/return/' +
          order.id +
          (locale ? '/web/en' : ''),
      });
      expect(payment.redirectUrl).not.toBeNull();
      expect(fake.calls.map(({ operation }) => operation)).toEqual([
        'status',
        'create',
        'status',
      ]);
    },
  );
});
