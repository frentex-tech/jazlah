import { Money } from '@common/money/money';
import type { PaymentsConfig } from '@config/payments-config.type';
import { PaymentProviderService } from './payment.service';
import { FakePaymentProvider } from './testing';

describe('PaymentProviderService', () => {
  it('looks up and refunds through the recorded provider after new attempts are switched off', async () => {
    const config: PaymentsConfig = {
      activeProvider: 'fake',
      deploymentEnv: 'development',
      publicBaseUrl: 'http://localhost',
    };
    const fake = new FakePaymentProvider();
    const service = new PaymentProviderService(config, [fake]);
    const payment = {
      id: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
      provider: 'fake',
      amount: Money.of(1999),
    } as const;
    const intent = await service.forProvider(payment.provider).createIntent({
      paymentId: payment.id,
      amount: payment.amount,
      returnUrl: 'http://localhost/return',
      callbackUrl: 'http://localhost/webhook/fake',
      lang: 'en',
    });
    fake.resolve(payment.id, 'captured');
    config.activeProvider = undefined;
    expect(service.activeProvider).toBeUndefined();
    const provider = service.forProvider(payment.provider);
    await expect(
      provider.getStatus({ providerRef: intent.providerRef }),
    ).resolves.toMatchObject({ status: 'captured' });
    await expect(
      provider.refund(payment.id, intent.providerRef, payment.amount),
    ).resolves.toMatchObject({ status: 'refunded' });
  });
});
